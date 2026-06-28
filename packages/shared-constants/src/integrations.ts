/** GAP-13 — webhook event catalog */
export const WEBHOOK_EVENTS = [
  'quote.approved',
  'quote.sent_to_factory',
  'optimization.complete',
  'member.invited',
] as const;

export type WebhookEventType = (typeof WEBHOOK_EVENTS)[number];

export const PROJECT_SSE_EVENTS = [
  'quote_status_changed',
  'optimization_complete',
  'validation_complete',
] as const;

export type ProjectSseEventType = (typeof PROJECT_SSE_EVENTS)[number];

export const API_KEY_PREFIX = 'fmos_live';

export const GDPR_JOB_TYPES = ['export', 'erasure'] as const;
export type GdprJobType = (typeof GDPR_JOB_TYPES)[number];

export const GDPR_JOB_STATUSES = ['pending', 'processing', 'completed', 'failed'] as const;
export type GdprJobStatus = (typeof GDPR_JOB_STATUSES)[number];

export const FLOOR_PLAN_FORMATS = ['dxf', 'svg', 'png'] as const;
export type FloorPlanFormat = (typeof FLOOR_PLAN_FORMATS)[number];
