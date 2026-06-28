import type { PanelRole } from '@fmos/shared-constants';
import type { ManufacturingRuleJson } from '@fmos/shared-validation';

export interface ModuleDimensions {
  widthMm: number;
  heightMm: number;
  depthMm: number;
}

export interface GeneratedPanelDraft {
  panelRole: PanelRole;
  lengthMm: number;
  widthMm: number;
  thicknessMm: number;
  grainVector: string;
  edgeBand: Record<string, boolean>;
}

const NO_EDGE: Record<string, boolean> = {};

/** Round to nearest 0.5 mm (REQ-PAN-004) */
export function roundToHalfMm(value: number): number {
  return Math.round(value * 2) / 2;
}

function applyReduction(value: number, reduction: number): number {
  return roundToHalfMm(value - reduction);
}

export function generateStandardBoxPanels(
  dims: ModuleDimensions,
  rules: ManufacturingRuleJson,
): GeneratedPanelDraft[] {
  const t = rules.panelThicknessMm;
  const backT = rules.backPanelThicknessMm;
  const red = rules.carcassReductionMarginMm;

  const effW = applyReduction(dims.widthMm, red);
  const effH = applyReduction(dims.heightMm, red);
  const effD = applyReduction(dims.depthMm, red);
  const innerW = roundToHalfMm(effW - 2 * t);

  const sideEdge: Record<string, boolean> = rules.edgeBandOnExposed
    ? { front: true, back: false, top: false, bottom: false, left: false, right: false }
    : NO_EDGE;

  const topEdge: Record<string, boolean> = rules.edgeBandOnExposed
    ? { front: true, back: false, top: false, bottom: false, left: false, right: false }
    : NO_EDGE;

  return [
    {
      panelRole: 'left',
      lengthMm: effD,
      widthMm: effH,
      thicknessMm: t,
      grainVector: 'vertical',
      edgeBand: { ...sideEdge },
    },
    {
      panelRole: 'right',
      lengthMm: effD,
      widthMm: effH,
      thicknessMm: t,
      grainVector: 'vertical',
      edgeBand: { ...sideEdge },
    },
    {
      panelRole: 'top',
      lengthMm: innerW,
      widthMm: effD,
      thicknessMm: t,
      grainVector: 'horizontal',
      edgeBand: { ...topEdge },
    },
    {
      panelRole: 'bottom',
      lengthMm: innerW,
      widthMm: effD,
      thicknessMm: t,
      grainVector: 'horizontal',
      edgeBand: { ...topEdge },
    },
    {
      panelRole: 'back',
      lengthMm: innerW,
      widthMm: roundToHalfMm(effH - 2 * t),
      thicknessMm: backT,
      grainVector: 'horizontal',
      edgeBand: NO_EDGE,
    },
  ];
}

export function generateWallBoxPanels(
  dims: ModuleDimensions,
  rules: ManufacturingRuleJson,
): GeneratedPanelDraft[] {
  const panels = generateStandardBoxPanels(dims, rules);
  return panels.filter((p) => p.panelRole !== 'bottom');
}

export function generateOpenShelfPanels(
  dims: ModuleDimensions,
  rules: ManufacturingRuleJson,
): GeneratedPanelDraft[] {
  const t = rules.panelThicknessMm;
  const red = rules.carcassReductionMarginMm;
  const effW = applyReduction(dims.widthMm, red);
  const effH = applyReduction(dims.heightMm, red);
  const effD = applyReduction(dims.depthMm, red);
  const innerW = roundToHalfMm(effW - 2 * t);
  const edge: Record<string, boolean> = rules.edgeBandOnExposed ? { front: true } : NO_EDGE;

  return [
    {
      panelRole: 'left',
      lengthMm: effD,
      widthMm: effH,
      thicknessMm: t,
      grainVector: 'vertical',
      edgeBand: edge,
    },
    {
      panelRole: 'right',
      lengthMm: effD,
      widthMm: effH,
      thicknessMm: t,
      grainVector: 'vertical',
      edgeBand: edge,
    },
    {
      panelRole: 'top',
      lengthMm: innerW,
      widthMm: effD,
      thicknessMm: t,
      grainVector: 'horizontal',
      edgeBand: edge,
    },
    {
      panelRole: 'bottom',
      lengthMm: innerW,
      widthMm: effD,
      thicknessMm: t,
      grainVector: 'horizontal',
      edgeBand: edge,
    },
  ];
}

export function generateFillerPanel(
  dims: ModuleDimensions,
  rules: ManufacturingRuleJson,
): GeneratedPanelDraft[] {
  const red = rules.carcassReductionMarginMm;
  return [
    {
      panelRole: 'left',
      lengthMm: applyReduction(dims.depthMm, red),
      widthMm: applyReduction(dims.heightMm, red),
      thicknessMm: rules.panelThicknessMm,
      grainVector: 'vertical',
      edgeBand: rules.edgeBandOnExposed ? { front: true } : NO_EDGE,
    },
  ];
}

export function generatePanelsForModule(
  dims: ModuleDimensions,
  rules: ManufacturingRuleJson,
): GeneratedPanelDraft[] {
  switch (rules.panelSet) {
    case 'wall_box':
      return generateWallBoxPanels(dims, rules);
    case 'open_shelf':
      return generateOpenShelfPanels(dims, rules);
    case 'filler':
      return generateFillerPanel(dims, rules);
    case 'standard_box':
    default:
      return generateStandardBoxPanels(dims, rules);
  }
}

export function splitPanelsBySection(
  panels: GeneratedPanelDraft[],
  widthMm: number,
  maxSectionWidthMm: number,
): GeneratedPanelDraft[] {
  if (widthMm <= maxSectionWidthMm) {
    return panels;
  }
  return panels;
}
