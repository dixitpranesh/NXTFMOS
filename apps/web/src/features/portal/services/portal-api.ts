import type { ApiPortalSummary } from '@fmos/shared-types';
import type { PortalActionInput } from '@fmos/shared-validation';
import { apiRequest } from '@/shared/lib/api-client';

export function getPortalSummary(token: string) {
  return apiRequest<ApiPortalSummary>(`/v1/portal/${token}`);
}

export function requestPortalOtp(token: string) {
  return apiRequest<{ sent: boolean; expiresAt: string }>(`/v1/portal/${token}/otp`, {
    method: 'POST',
  });
}

export function approvePortalQuote(token: string, input: PortalActionInput) {
  return apiRequest<{ quote: { status: string } }>(`/v1/portal/${token}/approve`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function rejectPortalQuote(token: string, input: PortalActionInput) {
  return apiRequest<{ quote: { status: string } }>(`/v1/portal/${token}/reject`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}
