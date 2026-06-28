import { Line, Rect, Group, Circle } from 'react-konva';
import type { ApiSpatialNode } from '@fmos/shared-types';
import { getModulesFromNodes, getWallsFromNodes } from '../../stores/canvas-store';

interface CanvasLayersProps {
  nodes: ApiSpatialNode[];
  selectedNodeId: string | null;
  wallDraftStart: { x: number; y: number } | null;
  pointer: { x: number; y: number } | null;
  scale: number;
  onSelectNode: (id: string) => void;
}

export function CanvasLayers({
  nodes,
  selectedNodeId,
  wallDraftStart,
  pointer,
  scale,
  onSelectNode,
}: CanvasLayersProps) {
  const walls = getWallsFromNodes(nodes);
  const modules = getModulesFromNodes(nodes);

  return (
    <Group scaleX={scale} scaleY={scale}>
      {walls.map((wall) => {
        const node = nodes.find((n) => n.id === wall.id)!;
        const isSelected = selectedNodeId === wall.id;
        return (
          <Line
            key={wall.id}
            points={[wall.start.x, wall.start.y, wall.end.x, wall.end.y]}
            stroke={isSelected ? '#1d4ed8' : '#334155'}
            strokeWidth={isSelected ? 120 : 100}
            lineCap="square"
            onClick={() => onSelectNode(node.id)}
            onTap={() => onSelectNode(node.id)}
          />
        );
      })}

      {modules.map((mod) => {
        const geom = mod.geometry as {
          offsetMm: number;
          widthMm: number;
          heightMm: number;
          depthMm: number;
        };
        const parentWall = walls.find((w) => w.id === mod.parentId);
        if (!parentWall) return null;

        const dx = parentWall.end.x - parentWall.start.x;
        const dy = parentWall.end.y - parentWall.start.y;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len;
        const uy = dy / len;
        const px = -uy;
        const py = ux;

        const anchorX = parentWall.start.x + ux * geom.offsetMm;
        const anchorY = parentWall.start.y + uy * geom.offsetMm;
        const isSelected = selectedNodeId === mod.id;

        return (
          <Group key={mod.id} onClick={() => onSelectNode(mod.id)} onTap={() => onSelectNode(mod.id)}>
            <Rect
              x={anchorX + px * 300}
              y={anchorY + py * 300}
              width={geom.widthMm}
              height={geom.depthMm}
              fill={isSelected ? '#93c5fd' : '#bfdbfe'}
              stroke={isSelected ? '#1d4ed8' : '#3b82f6'}
              strokeWidth={20}
              rotation={(Math.atan2(dy, dx) * 180) / Math.PI}
              offsetX={geom.widthMm / 2}
              offsetY={geom.depthMm / 2}
            />
          </Group>
        );
      })}

      {wallDraftStart && pointer && (
        <Line
          points={[wallDraftStart.x, wallDraftStart.y, pointer.x, pointer.y]}
          stroke="#2563eb"
          strokeWidth={80}
          dash={[200, 100]}
        />
      )}

      {wallDraftStart && (
        <Circle x={wallDraftStart.x} y={wallDraftStart.y} radius={80} fill="#2563eb" />
      )}
    </Group>
  );
}
