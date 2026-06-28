import { z } from 'zod';
import { QUOTE_STATUSES } from '@fmos/shared-constants';

export const quoteStatusSchema = z.enum(QUOTE_STATUSES);

export const createQuoteSchema = z.object({
  clientEmail: z.string().email().max(255).optional(),
});

export const transitionQuoteSchema = z.object({
  targetStatus: quoteStatusSchema,
  comment: z.string().max(1000).optional(),
});

export const portalOtpSchema = z.object({
  clientEmail: z.string().email().max(255).optional(),
});

export const portalActionSchema = z.object({
  otp: z.string().length(6).regex(/^\d{6}$/),
  reason: z.string().max(1000).optional(),
});

export const billingCheckoutSchema = z.object({
  planCode: z.enum(['free', 'starter', 'professional', 'enterprise']),
});

export const createPortalLinkSchema = z.object({
  clientEmail: z.string().email().max(255),
});

export type CreateQuoteInput = z.infer<typeof createQuoteSchema>;
export type TransitionQuoteInput = z.infer<typeof transitionQuoteSchema>;
export type PortalActionInput = z.infer<typeof portalActionSchema>;
export type BillingCheckoutInput = z.infer<typeof billingCheckoutSchema>;
export type CreatePortalLinkInput = z.infer<typeof createPortalLinkSchema>;
