import { create } from 'zustand';
import type { ApiSpatialNode } from '@fmos/shared-types';
import type { SpatialNodeType } from '@fmos/shared-constants';

export type CanvasTool = 'select' | 'wall' | 'module';

interface CanvasState {
  selectedNodeId: string | null;
  activeTool: CanvasTool;
  wallDraftStart: { x: number; y: number } | null;
  isSaving: boolean;
  syncedGeometry: Record<string, Record<string, unknown>>;
  setSelectedNodeId: (id: string | null) => void;
  setActiveTool: (tool: CanvasTool) => void;
  setWallDraftStart: (point: { x: number; y: number } | null) => void;
  setIsSaving: (saving: boolean) => void;
  setSyncedGeometry: (nodeId: string, geometry: Record<string, unknown>) => void;
}

export const useCanvasStore = create<CanvasState>((set) => ({
  selectedNodeId: null,
  activeTool: 'select',
  wallDraftStart: null,
  isSaving: false,
  syncedGeometry: {},
  setSelectedNodeId: (id) => set({ selectedNodeId: id }),
  setActiveTool: (tool) => set({ activeTool: tool, wallDraftStart: null }),
  setWallDraftStart: (point) => set({ wallDraftStart: point }),
  setIsSaving: (isSaving) => set({ isSaving }),
  setSyncedGeometry: (nodeId, geometry) =>
    set((s) => ({
      syncedGeometry: { ...s.syncedGeometry, [nodeId]: geometry },
    })),
}));

export const NODE_TYPE_LABELS: Record<SpatialNodeType, string> = {
  building: 'Building',
  floor: 'Floor',
  room: 'Room',
  wall: 'Wall',
  module: 'Module',
};

export function getWallsFromNodes(nodes: ApiSpatialNode[]) {
  return nodes
    .filter((n) => n.nodeType === 'wall')
    .map((n) => {
      const g = n.geometry as { start: { x: number; y: number }; end: { x: number; y: number } };
      return { id: n.id, start: g.start, end: g.end };
    });
}

export function getModulesFromNodes(nodes: ApiSpatialNode[]) {
  return nodes.filter((n) => n.nodeType === 'module');
}
