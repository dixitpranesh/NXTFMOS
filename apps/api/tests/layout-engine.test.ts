import { describe, it, expect } from 'vitest';
import { generateStandardBoxPanels, roundToHalfMm } from '../src/modules/panels/layout-engine.service.js';
import { defaultManufacturingRule } from '../../../prisma/seed/engineering.js';

describe('LayoutEngineService — AC-F001-01 reference dimensions', () => {
  const rules = defaultManufacturingRule();

  it('rounds to nearest 0.5 mm', () => {
    expect(roundToHalfMm(558.3)).toBe(558.5);
    expect(roundToHalfMm(558.2)).toBe(558);
  });

  it('generates standard base cabinet panels within ±0.5 mm of reference cut script', () => {
    const dims = { widthMm: 600, heightMm: 720, depthMm: 560 };
    const panels = generateStandardBoxPanels(dims, rules);

    const byRole = Object.fromEntries(panels.map((p) => [p.panelRole, p]));

    expect(byRole.left).toMatchObject({ lengthMm: 558, widthMm: 718, thicknessMm: 18 });
    expect(byRole.right).toMatchObject({ lengthMm: 558, widthMm: 718, thicknessMm: 18 });
    expect(byRole.top).toMatchObject({ lengthMm: 562, widthMm: 558, thicknessMm: 18 });
    expect(byRole.bottom).toMatchObject({ lengthMm: 562, widthMm: 558, thicknessMm: 18 });
    expect(byRole.back).toMatchObject({ lengthMm: 562, widthMm: 682, thicknessMm: 6 });
  });

  it('enforces lamination balance in rule defaults', () => {
    expect(rules.topLaminateThicknessMm).toBe(rules.bottomLaminateThicknessMm);
  });
});
