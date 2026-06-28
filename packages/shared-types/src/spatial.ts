import type { SpatialNodeType, QuoteStatus } from '@fmos/shared-constants';

export interface ApiProject {
  id: string;
  name: string;
  quoteStatus: QuoteStatus;
  editLocked: boolean;
  createdBy: string;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface ApiSpatialNode {
  id: string;
  orgId: string;
  projectId: string;
  parentId: string | null;
  nodeType: SpatialNodeType;
  geometry: Record<string, unknown>;
  attachmentRefV3: string | null;
  metadata: Record<string, unknown>;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface SpatialNodeTree extends ApiSpatialNode {
  children: SpatialNodeTree[];
}

export interface SpatialTreeResponse {
  nodes: SpatialNodeTree[];
}
