import type { PlatformConfigKey } from '@fmos/shared-constants';
import { apiRequest } from '@/shared/lib/api-client';

export interface PlatformConfigResponse {
  configKey: string;
  category?: string;
  version?: string;
  schemaVersion?: string;
  sourceFile?: string;
  updatedAt?: string;
  payload: unknown;
  cached?: boolean;
}

export interface ConfigCatalogResponse {
  items: Array<{
    configKey: string;
    category: string;
    version: string;
    schemaVersion: string;
    sourceFile: string | null;
    updatedAt: string;
  }>;
  availableKeys: string[];
}

export function getConfigCatalog(token: string) {
  return apiRequest<ConfigCatalogResponse>('/v1/config/catalog', { token });
}

export function getPlatformConfig(token: string, key: PlatformConfigKey) {
  return apiRequest<PlatformConfigResponse>(`/v1/config/${key}`, { token });
}

export function getGlobalMaterials(token: string) {
  return apiRequest<{ items: Array<{ id: string; code: string; name: string; baseRate: number }> }>(
    '/v1/catalog/materials',
    { token },
  );
}

export function getGlobalHardware(token: string) {
  return apiRequest<{ items: Array<{ id: string; sku: string; name: string; unitRate: number }> }>(
    '/v1/catalog/hardware',
    { token },
  );
}
