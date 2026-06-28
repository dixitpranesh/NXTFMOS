import { z } from 'zod';

const emailSchema = z.string().email().max(255).toLowerCase().trim();

/** REQ-IAM-001: min 8 alphanumeric characters */
export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128)
  .regex(/^[a-zA-Z0-9]+$/, 'Password must contain only alphanumeric characters');

export const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  orgName: z.string().min(1).max(255).trim(),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(128),
});

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export const updateOrganizationSchema = z.object({
  name: z.string().min(1).max(255).trim().optional(),
  branding: z.record(z.unknown()).optional(),
});

export const inviteMemberSchema = z.object({
  email: emailSchema,
  roleId: z.string().uuid(),
});

export const acceptInviteSchema = z.object({
  token: z.string().min(32).max(128),
  password: passwordSchema,
});

export const paginationQuerySchema = z.object({
  cursor: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type InviteMemberInput = z.infer<typeof inviteMemberSchema>;
export type AcceptInviteInput = z.infer<typeof acceptInviteSchema>;
export * from './spatial.js';
export * from './engineering.js';
export * from './commercial.js';
export * from './manufacturing.js';
export * from './integrations.js';
export * from './templates.js';
export * from './laminates.js';
