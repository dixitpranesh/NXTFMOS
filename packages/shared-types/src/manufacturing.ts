import type {
  ExportArtifactType,
  NestingAlgorithm,
  OptimizationStatus,
} from '@fmos/shared-constants';

export interface ApiOptimizationRun {
  id: string;
  orgId: string;
  projectId: string;
  status: OptimizationStatus;
  algorithm: NestingAlgorithm;
  kerfMm: number;
  sheetLengthMm: number;
  sheetWidthMm: number;
  wastePct: number | null;
  startedAt: string | null;
  completedAt: string | null;
  errorMessage: string | null;
  createdAt: string;
}

export interface ApiSheetLayoutItem {
  id: string;
  sheetIndex: number;
  panelId: string;
  panelRole: string;
  lengthMm: number;
  widthMm: number;
  xMm: number;
  yMm: number;
  rotated: boolean;
}

export interface ApiSheetLayout {
  index: number;
  lengthMm: number;
  widthMm: number;
  items: ApiSheetLayoutItem[];
}

export interface ApiOptimizationLayout {
  run: ApiOptimizationRun;
  sheets: ApiSheetLayout[];
}

export interface ApiExportDownload {
  type: ExportArtifactType;
  url: string;
  expiresAt: string;
  fileName: string;
}

export interface ApiOptimizationExport {
  downloads: ApiExportDownload[];
}

export interface ApiCutlistItem {
  id: string;
  panelId: string;
  panelRole: string;
  sheetIndex: number;
  cutSequence: number;
  lengthMm: number;
  widthMm: number;
  thicknessMm: number;
  materialName: string | null;
}
