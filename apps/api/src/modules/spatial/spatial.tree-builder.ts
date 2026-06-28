import type { ApiSpatialNode, SpatialNodeTree } from '@fmos/shared-types';

export function buildSpatialTree(nodes: ApiSpatialNode[]): SpatialNodeTree[] {
  const byId = new Map<string, SpatialNodeTree>();

  for (const node of nodes) {
    byId.set(node.id, { ...node, children: [] });
  }

  const roots: SpatialNodeTree[] = [];

  for (const node of byId.values()) {
    if (node.parentId && byId.has(node.parentId)) {
      byId.get(node.parentId)!.children.push(node);
    } else if (!node.parentId) {
      roots.push(node);
    }
  }

  return roots;
}
