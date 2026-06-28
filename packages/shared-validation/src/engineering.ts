import { z } from 'zod';
import { FURNITURE_TYPES, PANEL_ROLES, RULE_SCHEMA_VERSION } from '@fmos/shared-constants';

export const manufacturingRuleJsonSchema = z
  .object({
    carcassReductionMarginMm: z.number().min(0).max(50),
    panelThicknessMm: z.number().positive().max(50),
    backPanelThicknessMm: z.number().positive().max(25),
    topLaminateThicknessMm: z.number().min(0).max(5),
    bottomLaminateThicknessMm: z.number().min(0).max(5),
    defaultMaterialCode: z.string().min(1).max(100),
    panelSet: z.enum(['standard_box', 'wall_box', 'open_shelf', 'filler']),
    maxSectionWidthMm: z.number().positive().max(3000),
    edgeBandOnExposed: z.boolean(),
    edgeBandRatePerMm: z.number().min(0).optional(),
  })
  .refine(
    (data) => data.topLaminateThicknessMm === data.bottomLaminateThicknessMm,
    {
      message: 'Top and bottom laminate thickness must match (REQ-PAN-003)',
      path: ['bottomLaminateThicknessMm'],
    },
  );

export const createRuleSchema = z.object({
  furnitureType: z.enum(FURNITURE_TYPES),
  manufacturingRuleJson: manufacturingRuleJsonSchema,
  schemaVersion: z.literal(RULE_SCHEMA_VERSION).default(RULE_SCHEMA_VERSION),
});

export const updateRuleSchema = z.object({
  manufacturingRuleJson: manufacturingRuleJsonSchema,
  schemaVersion: z.literal(RULE_SCHEMA_VERSION).optional(),
});

export const ruleListQuerySchema = z.object({
  cursor: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  furnitureType: z.enum(FURNITURE_TYPES).optional(),
});

export const createMaterialSchema = z.object({
  name: z.string().min(1).max(255).trim(),
  globalMaterialId: z.string().uuid().optional(),
  overrideRate: z.number().min(0).optional(),
  overrideMetadata: z.record(z.unknown()).optional(),
});

export const updateInventorySchema = z.object({
  quantity: z.number().int().min(0),
  reorderLevel: z.number().int().min(0).optional(),
  sheetLength: z.number().positive().optional(),
  sheetWidth: z.number().positive().optional(),
});

export const bomCompareSchema = z.object({
  previewHash: z.string().min(1).max(128),
  previewLineItems: z.array(
    z.object({
      itemType: z.enum(['panel', 'edge_band', 'hardware', 'labor']),
      referenceId: z.string(),
      quantity: z.number(),
      lineCost: z.number(),
    }),
  ),
});

export const moduleMetadataSchema = z.object({
  furnitureType: z.enum(FURNITURE_TYPES).optional(),
  materialId: z.string().uuid().optional(),
});

export const panelEdgeBandSchema = z.object({
  top: z.boolean().optional(),
  bottom: z.boolean().optional(),
  left: z.boolean().optional(),
  right: z.boolean().optional(),
  front: z.boolean().optional(),
  back: z.boolean().optional(),
});

export const generatedPanelSchema = z.object({
  panelRole: z.enum(PANEL_ROLES),
  lengthMm: z.number(),
  widthMm: z.number(),
  thicknessMm: z.number(),
  grainVector: z.string().nullable(),
  materialId: z.string().uuid().nullable(),
  edgeBand: panelEdgeBandSchema,
});

export type ManufacturingRuleJson = z.infer<typeof manufacturingRuleJsonSchema>;
export type CreateRuleInput = z.infer<typeof createRuleSchema>;
export type UpdateRuleInput = z.infer<typeof updateRuleSchema>;
export type CreateMaterialInput = z.infer<typeof createMaterialSchema>;
export type UpdateInventoryInput = z.infer<typeof updateInventorySchema>;
export type BomCompareInput = z.infer<typeof bomCompareSchema>;
