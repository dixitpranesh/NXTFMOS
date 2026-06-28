import { useEffect } from 'react';
import type { ApiSpatialNode } from '@fmos/shared-types';
import { useCanvasStore } from '../stores/canvas-store';

/**
 * Keeps 2D canvas selection and 3D viewport in sync (REQ-CAD-004).
 * Authoritative geometry is persisted at save boundary via debounced PATCH.
 */
export function useSpatialSync(nodes: ApiSpatialNode[]) {
  const selectedNodeId = useCanvasStore((s) => s.selectedNodeId);

  useEffect(() => {
    if (!selectedNodeId) return;
    const node = nodes.find((n) => n.id === selectedNodeId);
    if (node) {
      useCanvasStore.getState().setSyncedGeometry(node.id, node.geometry);
    }
  }, [nodes, selectedNodeId]);

  return { selectedNodeId };
}
