import { z } from 'zod';
import {
  DEFAULT_KERF_MM,
  DEFAULT_SHEET_LENGTH_MM,
  DEFAULT_SHEET_WIDTH_MM,
  EXPORT_ARTIFACT_TYPES,
  NESTING_ALGORITHMS,
} from '@fmos/shared-constants';

export const optimizeProjectSchema = z.object({
  algorithm: z.enum(NESTING_ALGORITHMS).default('guillotine'),
  kerfMm: z.coerce.number().min(0).max(20).default(DEFAULT_KERF_MM),
  sheetLengthMm: z.coerce.number().min(100).max(5000).default(DEFAULT_SHEET_LENGTH_MM),
  sheetWidthMm: z.coerce.number().min(100).max(5000).default(DEFAULT_SHEET_WIDTH_MM),
});

export const exportOptimizationSchema = z.object({
  type: z.enum([...EXPORT_ARTIFACT_TYPES, 'all']).default('all'),
});

export type OptimizeProjectInput = z.infer<typeof optimizeProjectSchema>;
export type ExportOptimizationInput = z.infer<typeof exportOptimizationSchema>;
