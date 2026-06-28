import type { QuoteStatus } from './spatial.js';

/** REQ-QTE-001 state machine transitions */
export const QUOTE_TRANSITIONS: Record<QuoteStatus, readonly QuoteStatus[]> = {
  draft: ['pending_review'],
  pending_review: ['approved', 'draft'],
  approved: ['sent_to_factory'],
  sent_to_factory: [],
};

export const QUOTE_LOCK_STATUSES: readonly QuoteStatus[] = ['approved', 'sent_to_factory'];

export const SUBSCRIPTION_STATUSES = ['active', 'past_due', 'suspended', 'canceled'] as const;
export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number];

export const INVOICE_STATUSES = ['pending', 'paid', 'failed'] as const;
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];

export const DUNNING_STAGES = ['alert', 'suspend', 'cancel'] as const;
export type DunningStage = (typeof DUNNING_STAGES)[number];

/** Portal rate limits per API plan */
export const PORTAL_OTP_SEND_LIMIT_PER_HOUR = 3;
export const PORTAL_OTP_VERIFY_LIMIT = 5;
export const PORTAL_OTP_TTL_MINUTES = 10;
export const PORTAL_TOKEN_TTL_DAYS = 7;

/** A-IMP-07 dunning schedule (GAP — documented assumption) */
export const DUNNING_ALERT_DAYS = 3;
export const DUNNING_SUSPEND_DAYS = 7;
export const DUNNING_CANCEL_DAYS = 14;
