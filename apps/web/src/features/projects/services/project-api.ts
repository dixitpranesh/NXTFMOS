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
