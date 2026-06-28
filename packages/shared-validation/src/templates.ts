import { z } from 'zod';
import { FURNITURE_TYPES } from '@fmos/shared-constants';
import { moduleGeometrySchema } from './spatial.js';

export const templateItemSchema = z.object({
  nodeType: z.literal('module'),
  geometry: moduleGeometrySchema,
  metadata: z.record(z.unknown()).default({}),
  sortOrder: z.number().int().min(0).default(0),
});

export const createTemplateSchema = z.object({
  name: z.string().min(1).max(255).trim(),
  description: z.string().max(1000).optional(),
  furnitureType: z.enum(FURNITURE_TYPES),
  items: z.array(templateItemSchema).min(1),
});

export const applyTemplateSchema = z.object({
  projectId: z.string().uuid(),
  parentId: z.string().uuid(),
  offsetMm: z.number().min(0).optional(),
});

export type CreateTemplateInput = z.infer<typeof createTemplateSchema>;
export type ApplyTemplateInput = z.infer<typeof applyTemplateSchema>;
