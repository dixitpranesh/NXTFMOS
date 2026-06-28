import type { GeneratedPanelDraft } from './layout-engine.service.js';

export interface BoringPoint {
  x: number;
  y: number;
  diameter: number;
  type: 'shelf_pin' | 'hinge' | 'anchor';
}

/** Standard CNC anchor points per panel role (TDD §8.1 step 6) */
export function computeBoringPoints(draft: GeneratedPanelDraft): BoringPoint[] {
  const points: BoringPoint[] = [];

  if (draft.panelRole === 'left' || draft.panelRole === 'right') {
    const rowCount = Math.max(3, Math.floor(draft.widthMm / 128));
    for (let i = 0; i < rowCount; i++) {
      const y = 64 + i * 128;
      if (y < draft.widthMm - 32) {
        points.push({ x: 37, y, diameter: 5, type: 'shelf_pin' });
        points.push({ x: draft.lengthMm - 37, y, diameter: 5, type: 'shelf_pin' });
      }
    }
  }

  if (points.length === 0) {
    points.push({
      x: Math.min(50, draft.lengthMm / 2),
      y: Math.min(50, draft.widthMm / 2),
      diameter: 5,
      type: 'anchor',
    });
  }

  return points;
}
