import type {
  ApiSpatialNode,
  SpatialNodeTree,
  SpatialTreeResponse,
} from '@fmos/shared-types';
import type { CreateSpatialNodeInput, UpdateSpatialNodeInput } from '@fmos/shared-validation';
import { apiRequest } from '@/shared/lib/api-client';

export function getSpatialTree(token: string, projectId: string) {
  return apiRequest<SpatialTreeResponse>(`/v1/projects/${projectId}/tree`, { token });
}

export function createSpatialNode(
  token: string,
  projectId: string,
  data: CreateSpatialNodeInput,
) {
  return apiRequest<{ node: ApiSpatialNode }>(`/v1/projects/${projectId}/nodes`, {
    method: 'POST',
    token,
    body: JSON.stringify(data),
  });
}

export function updateSpatialNode(token: string, nodeId: string, data: UpdateSpatialNodeInput) {
  return apiRequest<{ node: ApiSpatialNode }>(`/v1/nodes/${nodeId}`, {
    method: 'PATCH',
    token,
    body: JSON.stringify(data),
  });
}

export function deleteSpatialNode(token: string, nodeId: string) {
  return apiRequest<void>(`/v1/nodes/${nodeId}`, { method: 'DELETE', token });
}

export function flattenTree(nodes: SpatialNodeTree[]): ApiSpatialNode[] {
  const result: ApiSpatialNode[] = [];
  const walk = (list: SpatialNodeTree[]) => {
    for (const node of list) {
      const { children, ...rest } = node;
      result.push(rest);
      walk(children);
    }
  };
  walk(nodes);
  return result;
}
