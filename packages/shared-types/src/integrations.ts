import type { GdprJobStatus, GdprJobType, WebhookEventType } from '@fmos/shared-constants';
import type { PermissionCode } from '@fmos/shared-constants';

export interface ApiApiKey {
  id: string;
  orgId: string;
  name: string;
  keyPrefix: string;
  scopes: PermissionCode[];
  revokedAt: string | null;
  createdAt: string;
}

export interface ApiApiKeyCreated extends ApiApiKey {
  secret: string;
}

export interface ApiWebhookConfig {
  id: string;
  orgId: string;
  url: string;
  events: WebhookEventType[];
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ApiWebhookDelivery {
  id: string;
  eventType: string;
  status: string;
  responseCode: number | null;
  attemptCount: number;
  deliveredAt: string | null;
  createdAt: string;
}

export interface ApiGdprJob {
  id: string;
  orgId: string;
  jobType: GdprJobType;
  status: GdprJobStatus;
  downloadUrl: string | null;
  expiresAt: string | null;
  errorMessage: string | null;
  createdAt: string;
  completedAt: string | null;
}

export interface ApiAuditLogEntry {
  id: string;
  orgId: string | null;
  userId: string | null;
  action: string;
  entity: string;
  entityId: string | null;
  payload: Record<string, unknown> | null;
  createdAt: string;
}
