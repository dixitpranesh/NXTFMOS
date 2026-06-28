import { z } from 'zod';
import { SPATIAL_NODE_TYPES } from '@fmos/shared-constants';

export const pointSchema = z.object({
  x: z.number(),
  y: z.number(),
});

export const buildingGeometrySchema = z.object({
  label: z.string().max(255).optional(),
  origin: pointSchema.optional(),
});

export const floorGeometrySchema = z.object({
  label: z.string().max(255).optional(),
  elevationMm: z.number().optional(),
});

export const roomGeometrySchema = z.object({
  label: z.string().max(255).optional(),
  polygon: z.array(pointSchema).min(3),
});

export const wallGeometrySchema = z.object({
  start: pointSchema,
  end: pointSchema,
  thicknessMm: z.number().positive().default(100),
});

export const moduleGeometrySchema = z.object({
  offsetMm: z.number().min(0),
  widthMm: z.number().positive(),
  heightMm: z.number().positive(),
  depthMm: z.number().positive(),
});

export const spatialNodeTypeSchema = z.enum(SPATIAL_NODE_TYPES);

export const geometrySchemaByType = {
  building: buildingGeometrySchema,
  floor: floorGeometrySchema,
  room: roomGeometrySchema,
  wall: wallGeometrySchema,
  module: moduleGeometrySchema,
} as const;

export function validateGeometry(nodeType: z.infer<typeof spatialNodeTypeSchema>, geometry: unknown) {
  return geometrySchemaByType[nodeType].parse(geometry);
}

export const createSpatialNodeSchema = z.object({
  parentId: z.string().uuid().nullable(),
  nodeType: spatialNodeTypeSchema,
  geometry: z.record(z.unknown()),
  attachmentRefV3: z.string().max(255).optional(),
  metadata: z.record(z.unknown()).optional(),
});

export const updateSpatialNodeSchema = z.object({
  geometry: z.record(z.unknown()).optional(),
  metadata: z.record(z.unknown()).optional(),
  attachmentRefV3: z.string().max(255).optional(),
  version: z.number().int().positive(),
});

export const createProjectSchema = z.object({
  name: z.string().min(1).max(255).trim(),
});

export const updateProjectSchema = z.object({
  name: z.string().min(1).max(255).trim().optional(),
});

export const projectListQuerySchema = z.object({
  cursor: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  quoteStatus: z.enum(['draft', 'pending_review', 'approved', 'sent_to_factory']).optional(),
  search: z.string().max(255).optional(),
});

export type CreateSpatialNodeInput = z.infer<typeof createSpatialNodeSchema>;
export type UpdateSpatialNodeInput = z.infer<typeof updateSpatialNodeSchema>;
export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
