import type { FurnitureType } from '@fmos/shared-constants';

export interface ApiTemplateItem {
  id: string;
  nodeType: string;
  geometry: Record<string, unknown>;
  metadata: Record<string, unknown>;
  sortOrder: number;
}

export interface ApiTemplate {
  id: string;
  orgId: string;
  name: string;
  description: string | null;
  furnitureType: FurnitureType;
  items: ApiTemplateItem[];
  createdAt: string;
  updatedAt: string;
}
