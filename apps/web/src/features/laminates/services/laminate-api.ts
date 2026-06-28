import type { ApiLaminate, LaminateBrandsResponse, LaminateListResponse } from '@fmos/shared-types';
import { apiRequest } from '@/shared/lib/api-client';

export interface LaminateListParams {
  search?: string;
  brand?: string;
  category?: string;
  catalog?: string;
  finish?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}

function buildQuery(params: LaminateListParams): string {
  const q = new URLSearchParams();
  if (params.search) q.set('search', params.search);
  if (params.brand) q.set('brand', params.brand);
  if (params.category) q.set('category', params.category);
  if (params.catalog) q.set('catalog', params.catalog);
  if (params.finish) q.set('finish', params.finish);
  if (params.status) q.set('status', params.status);
  if (params.page) q.set('page', String(params.page));
  if (params.pageSize) q.set('pageSize', String(params.pageSize));
  const s = q.toString();
  return s ? `?${s}` : '';
}

export function listLaminates(token: string, params: LaminateListParams = {}) {
  return apiRequest<LaminateListResponse>(`/v1/laminates${buildQuery(params)}`, { token });
}

export function getLaminate(token: string, id: string) {
  return apiRequest<ApiLaminate>(`/v1/laminates/${encodeURIComponent(id)}`, { token });
}

export function getLaminateBrands(token: string) {
  return apiRequest<LaminateBrandsResponse>('/v1/laminates/brands', { token });
}
