export const OPTIMIZATION_STATUSES = [
  'pending',
  'processing',
  'completed',
  'failed',
] as const;

export type OptimizationStatus = (typeof OPTIMIZATION_STATUSES)[number];

export const NESTING_ALGORITHMS = ['guillotine'] as const;

export type NestingAlgorithm = (typeof NESTING_ALGORITHMS)[number];

export { DEFAULT_SHEET_LENGTH_MM, DEFAULT_SHEET_WIDTH_MM } from './engineering.js';

export const DEFAULT_KERF_MM = 3;

export const EXPORT_ARTIFACT_TYPES = ['cutlist', 'edgeband', 'gcode'] as const;

export type ExportArtifactType = (typeof EXPORT_ARTIFACT_TYPES)[number];

export const DEFAULT_MACHINE_PROFILE = 'generic-router-v1';
