import type { FurnitureType, PanelRole } from '@fmos/shared-constants';

export interface ApiGlobalMaterial {
  id: string;
  code: string;
  name: string;
  density: number | null;
  laminateThickness: number | null;
  baseRate: number;
  metadata: Record<string, unknown>;
}

export interface ApiMaterial {
  id: string;
  orgId: string;
  name: string;
  globalMaterialId: string | null;
  globalMaterial?: ApiGlobalMaterial | null;
  overrideRate: number | null;
  overrideMetadata: Record<string, unknown>;
  effectiveRate: number;
}

export interface ApiMaterialInventory {
  id: string;
  materialId: string;
  sheetLength: number;
  sheetWidth: number;
  quantity: number;
  reorderLevel: number;
  updatedAt: string;
}

export interface ApiRuleRegistry {
  id: string;
  orgId: string | null;
  furnitureType: FurnitureType;
  manufacturingRuleJson: Record<string, unknown>;
  schemaVersion: string;
  createdAt: string;
  updatedAt: string;
}

export interface ApiPanel {
  id: string;
  orgId: string;
  moduleId: string;
  panelRole: PanelRole;
  lengthMm: number;
  widthMm: number;
  thicknessMm: number;
  grainVector: string | null;
  materialId: string | null;
  edgeBand: Record<string, boolean>;
  boringPoints: unknown[];
  createdAt: string;
  updatedAt: string;
}

export interface RuleWarning {
  ruleId: string;
  moduleId: string;
  severity: 'warning' | 'error';
  message: string;
}

export interface RuleEvaluationResult {
  passed: boolean;
  warnings: RuleWarning[];
  errors: RuleWarning[];
  panelCount: number;
}

export interface BomLineItem {
  itemType: 'panel' | 'edge_band' | 'hardware' | 'labor';
  referenceId: string;
  description: string;
  quantity: number;
  baseRate: number;
  marginMultiplier: number;
  lineCost: number;
}

export interface ApiBom {
  lineItems: BomLineItem[];
  taxableValue: number;
  cgst: number;
  sgst: number;
  wastePct: number | null;
  gstRatePercent: number;
}

export interface BomCompareResult {
  serverHash: string;
  hasDiscrepancy: boolean;
  logged: boolean;
}
