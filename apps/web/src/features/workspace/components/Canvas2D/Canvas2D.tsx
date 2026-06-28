import { useCallback, useRef, useState } from 'react';
import { Stage, Layer } from 'react-konva';
import type { KonvaEventObject } from 'konva/lib/Node';
import type { ApiSpatialNode } from '@fmos/shared-types';
import { useCanvasStore, getWallsFromNodes } from '../../stores/canvas-store';
import { snapPoint, projectPointOnWall, buildAttachmentRef } from '../../lib/snapping';
import { CanvasLayers } from './CanvasLayers';

const SCALE = 0.05;

interface Canvas2DProps {
  nodes: ApiSpatialNode[];
  selectedRoomId: string | null;
  onCreateWall: (geometry: {
    start: { x: number; y: number };
    end: { x: number; y: number };
    thicknessMm: number;
  }) => void;
  onCreateModule: (
    wallId: string,
    geometry: { offsetMm: number; widthMm: number; heightMm: number; depthMm: number },
    attachmentRefV3: string,
  ) => void;
}

export function Canvas2D({
  nodes,
  selectedRoomId,
  onCreateWall,
  onCreateModule,
}: Canvas2DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [pointer, setPointer] = useState<{ x: number; y: number } | null>(null);

  const {
    activeTool,
    wallDraftStart,
    selectedNodeId,
    setSelectedNodeId,
    setWallDraftStart,
  } = useCanvasStore();

  const walls = getWallsFromNodes(nodes);

  const toWorld = useCallback((stageX: number, stageY: number) => {
    return { x: stageX / SCALE, y: stageY / SCALE };
  }, []);

  const handleStageClick = (e: KonvaEventObject<MouseEvent | TouchEvent>) => {
    if (e.target === e.target.getStage()) {
      setSelectedNodeId(null);
    }
  };

  const handlePointerMove = (e: KonvaEventObject<MouseEvent>) => {
    const stage = e.target.getStage();
    if (!stage) return;
    const pos = stage.getPointerPosition();
    if (!pos) return;
    const world = toWorld(pos.x, pos.y);
    const snapped = snapPoint(world, walls);
    setPointer(snapped);
  };

  const handlePointerClick = (e: KonvaEventObject<MouseEvent>) => {
    const stage = e.target.getStage();
    if (!stage || e.target !== stage) return;

    const pos = stage.getPointerPosition();
    if (!pos) return;
    const world = snapPoint(toWorld(pos.x, pos.y), walls);

    if (activeTool === 'wall') {
      if (!selectedRoomId) return;
      if (!wallDraftStart) {
        setWallDraftStart(world);
        return;
      }
      onCreateWall({
        start: wallDraftStart,
        end: world,
        thicknessMm: 100,
      });
      setWallDraftStart(null);
      return;
    }

    if (activeTool === 'module') {
      for (const wall of walls) {
        const proj = projectPointOnWall(world, wall);
        if (Math.hypot(world.x - proj.point.x, world.y - proj.point.y) < 200) {
          onCreateModule(
            wall.id,
            { offsetMm: proj.offsetMm, widthMm: 600, heightMm: 720, depthMm: 560 },
            buildAttachmentRef(wall.id, proj.offsetMm),
          );
          return;
        }
      }
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full overflow-hidden rounded-lg border border-slate-200 bg-white"
      role="application"
      aria-label="2D design canvas"
    >
      <Stage
        width={containerRef.current?.clientWidth ?? 800}
        height={containerRef.current?.clientHeight ?? 600}
        onMouseMove={handlePointerMove}
        onClick={handlePointerClick}
        onTap={handlePointerClick as never}
        onMouseDown={handleStageClick}
        className="cursor-crosshair"
      >
        <Layer>
          <CanvasLayers
            nodes={nodes}
            selectedNodeId={selectedNodeId}
            wallDraftStart={wallDraftStart}
            pointer={pointer}
            scale={SCALE}
            onSelectNode={setSelectedNodeId}
          />
        </Layer>
      </Stage>
      {!selectedRoomId && activeTool === 'wall' && (
        <div className="absolute bottom-4 left-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Select a room in the hierarchy before drawing walls.
        </div>
      )}
    </div>
  );
}
