import type { ApiGdprJob } from '@fmos/shared-types';
import { apiRequest } from '@/shared/lib/api-client';

const API_BASE = import.meta.env.VITE_API_URL ?? '';

export function startGdprExport(token: string) {
  return apiRequest<{ job: ApiGdprJob }>('/v1/organizations/current/export', {
    token,
    method: 'POST',
  });
}

export function getGdprJob(token: string, jobId: string) {
  return apiRequest<{ job: ApiGdprJob }>(`/v1/organizations/current/export/${jobId}`, { token });
}

export async function downloadGdprExport(token: string, jobId: string) {
  const response = await fetch(
    `${API_BASE}/v1/organizations/current/export/${jobId}/download`,
    {
      headers: { Authorization: `Bearer ${token}` },
      credentials: 'include',
    },
  );
  if (!response.ok) {
    throw new Error('Download failed');
  }
  const blob = await response.blob();
  const disposition = response.headers.get('Content-Disposition');
  const fileName =
    disposition?.match(/filename="(.+)"/)?.[1] ?? `gdpr-export-${jobId}.json`;
  return { blob, fileName };
}

export function scheduleGdprErasure(token: string) {
  return apiRequest<{ job: ApiGdprJob }>('/v1/organizations/current', {
    token,
    method: 'DELETE',
  });
}
