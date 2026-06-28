import { z } from 'zod';
import { PERMISSION_CODES, WEBHOOK_EVENTS } from '@fmos/shared-constants';

export const createApiKeySchema = z.object({
  name: z.string().min(1).max(100).trim(),
  scopes: z
    .array(z.enum(PERMISSION_CODES))
    .min(1, 'At least one scope is required'),
});

export const createWebhookSchema = z.object({
  url: z.string().url().max(500),
  events: z.array(z.enum(WEBHOOK_EVENTS)).min(1),
  secret: z.string().min(16).max(128).optional(),
});

export const updateWebhookSchema = z.object({
  url: z.string().url().max(500).optional(),
  events: z.array(z.enum(WEBHOOK_EVENTS)).min(1).optional(),
  enabled: z.boolean().optional(),
});

export const floorPlanExportSchema = z.object({
  format: z.enum(['dxf', 'svg', 'png']).default('svg'),
});

export type CreateApiKeyInput = z.infer<typeof createApiKeySchema>;
export type CreateWebhookInput = z.infer<typeof createWebhookSchema>;
export type UpdateWebhookInput = z.infer<typeof updateWebhookSchema>;
