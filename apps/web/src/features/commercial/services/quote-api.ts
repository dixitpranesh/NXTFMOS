import type { ApiQuote, ApiQuoteRevision } from '@fmos/shared-types';
import type { CreatePortalLinkInput, TransitionQuoteInput } from '@fmos/shared-validation';
import { apiRequest } from '@/shared/lib/api-client';

export function getActiveQuote(token: string, projectId: string) {
  return apiRequest<{ quote: ApiQuote | null }>(`/v1/projects/${projectId}/quotes/active`, {
    token,
  });
}

export function createQuote(token: string, projectId: string, clientEmail?: string) {
  return apiRequest<{ quote: ApiQuote }>(`/v1/projects/${projectId}/quotes`, {
    token,
    method: 'POST',
    body: JSON.stringify(clientEmail ? { clientEmail } : {}),
  });
}

export function transitionQuote(token: string, quoteId: string, input: TransitionQuoteInput) {
  return apiRequest<{ quote: ApiQuote }>(`/v1/quotes/${quoteId}/transition`, {
    token,
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function getQuoteHistory(token: string, quoteId: string) {
  return apiRequest<{ revisions: ApiQuoteRevision[] }>(`/v1/quotes/${quoteId}/history`, {
    token,
  });
}

export function createPortalLink(token: string, quoteId: string, input: CreatePortalLinkInput) {
  return apiRequest<{ portalUrl: string; expiresAt: string; token: string }>(
    `/v1/quotes/${quoteId}/portal-link`,
    { token, method: 'POST', body: JSON.stringify(input) },
  );
}
