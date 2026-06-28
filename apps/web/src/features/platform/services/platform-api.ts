import type { ApiAuditLogEntry } from '@fmos/shared-types';
import { apiRequest } from '@/shared/lib/api-client';

export function listAuditLog(token: string, params?: { orgId?: string; cursor?: string }) {
  const query = new URLSearchParams();
  if (params?.orgId) query.set('orgId', params.orgId);
  if (params?.cursor) query.set('cursor', params.cursor);
  const qs = query.toString();
  return apiRequest<{ items: ApiAuditLogEntry[]; nextCursor: string | null }>(
    `/v1/platform/audit-log${qs ? `?${qs}` : ''}`,
    { token },
  );
}

export function unlockUser(token: string, userId: string) {
  return apiRequest<{ unlocked: boolean; userId: string }>(`/v1/platform/users/${userId}/unlock`, {
    token,
    method: 'POST',
  });
}
