import type {
  ApiApiKey,
  ApiApiKeyCreated,
  ApiWebhookConfig,
  ApiWebhookDelivery,
} from '@fmos/shared-types';
import type { PermissionCode, WebhookEventType } from '@fmos/shared-constants';
import { apiRequest } from '@/shared/lib/api-client';

export function listApiKeys(token: string) {
  return apiRequest<{ items: ApiApiKey[] }>('/v1/api-keys', { token });
}

export function createApiKey(
  token: string,
  input: { name: string; scopes: PermissionCode[] },
) {
  return apiRequest<ApiApiKeyCreated>('/v1/api-keys', {
    token,
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function revokeApiKey(token: string, id: string) {
  return apiRequest<void>(`/v1/api-keys/${id}`, { token, method: 'DELETE' });
}

export function listWebhooks(token: string) {
  return apiRequest<{ items: ApiWebhookConfig[] }>('/v1/webhooks', { token });
}

export function createWebhook(
  token: string,
  input: { url: string; events: WebhookEventType[]; secret?: string },
) {
  return apiRequest<{ webhook: ApiWebhookConfig; secret: string }>('/v1/webhooks', {
    token,
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateWebhook(
  token: string,
  id: string,
  input: { url?: string; events?: WebhookEventType[]; enabled?: boolean },
) {
  return apiRequest<{ webhook: ApiWebhookConfig }>(`/v1/webhooks/${id}`, {
    token,
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export function deleteWebhook(token: string, id: string) {
  return apiRequest<void>(`/v1/webhooks/${id}`, { token, method: 'DELETE' });
}

export function listWebhookDeliveries(token: string, webhookId: string) {
  return apiRequest<{ items: ApiWebhookDelivery[] }>(`/v1/webhooks/${webhookId}/deliveries`, {
    token,
  });
}

export function testWebhook(token: string, webhookId: string) {
  return apiRequest<{ delivered: boolean; statusCode?: number; signature?: string }>(
    `/v1/webhooks/${webhookId}/test`,
    { token, method: 'POST' },
  );
}
