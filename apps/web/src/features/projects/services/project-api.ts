import type { ApiProject, PaginatedResponse } from '@fmos/shared-types';
import type { CreateProjectInput, UpdateProjectInput } from '@fmos/shared-validation';
import { apiRequest } from '@/shared/lib/api-client';

export function listProjects(token: string, params?: { search?: string; cursor?: string }) {
  const query = new URLSearchParams();
  if (params?.search) query.set('search', params.search);
  if (params?.cursor) query.set('cursor', params.cursor);
  const qs = query.toString();
  return apiRequest<PaginatedResponse<ApiProject>>(`/v1/projects${qs ? `?${qs}` : ''}`, { token });
}

export function getProject(token: string, id: string) {
  return apiRequest<{ project: ApiProject; quoteStatus: string; editLocked: boolean }>(
    `/v1/projects/${id}`,
    { token },
  );
}

export function createProject(token: string, data: CreateProjectInput) {
  return apiRequest<{ project: ApiProject }>('/v1/projects', {
    method: 'POST',
    token,
    body: JSON.stringify(data),
  });
}

export function updateProject(token: string, id: string, data: UpdateProjectInput) {
  return apiRequest<{ project: ApiProject }>(`/v1/projects/${id}`, {
    method: 'PATCH',
    token,
    body: JSON.stringify(data),
  });
}

export function deleteProject(token: string, id: string) {
  return apiRequest<void>(`/v1/projects/${id}`, { method: 'DELETE', token });
}

const API_BASE = import.meta.env.VITE_API_URL ?? '';

export async function exportFloorPlan(
  token: string,
  projectId: string,
  format: 'dxf' | 'svg' | 'png',
) {
  const response = await fetch(
    `${API_BASE}/v1/projects/${projectId}/export?format=${format}`,
    {
      headers: { Authorization: `Bearer ${token}` },
      credentials: 'include',
    },
  );
  if (!response.ok) {
    throw new Error('Export failed');
  }
  const blob = await response.blob();
  const disposition = response.headers.get('Content-Disposition');
  const fileName =
    disposition?.match(/filename="(.+)"/)?.[1] ?? `floor-plan.${format}`;
  return { blob, fileName };
}
