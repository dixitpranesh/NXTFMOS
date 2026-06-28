import { describe, it, expect } from 'vitest';
import { runGuillotineNesting } from './guillotine.algorithm.js';

describe('Guillotine nesting', () => {
  const sheet = { lengthMm: 2440, widthMm: 1220, kerfMm: 3 };

  it('places panels on a single sheet when they fit (REQ-NST-003)', () => {
    const result = runGuillotineNesting(
      [
        { id: 'p1', lengthMm: 600, widthMm: 400, grainVector: 'vertical' },
        { id: 'p2', lengthMm: 500, widthMm: 350, grainVector: 'vertical' },
      ],
      sheet,
    );
    expect(result.placements).toHaveLength(2);
    expect(result.sheetCount).toBe(1);
    expect(result.wastePct).toBeGreaterThanOrEqual(0);
  });

  it('uses multiple sheets when panels do not fit on one', () => {
    const result = runGuillotineNesting(
      Array.from({ length: 20 }, (_, i) => ({
        id: `p${i}`,
        lengthMm: 800,
        widthMm: 600,
        grainVector: 'vertical' as const,
      })),
      sheet,
    );
    expect(result.sheetCount).toBeGreaterThan(1);
    expect(result.placements).toHaveLength(20);
  });

  it('adds kerf to panel boundaries (REQ-NST-005)', () => {
    const result = runGuillotineNesting(
      [{ id: 'p1', lengthMm: 100, widthMm: 100, grainVector: null }],
      { ...sheet, kerfMm: 5 },
    );
    const placed = result.placements[0]!;
    expect(placed.placedLengthMm).toBeGreaterThanOrEqual(105);
    expect(placed.placedWidthMm).toBeGreaterThanOrEqual(105);
  });

  it('respects grain direction constraints', () => {
    expect(() =>
      runGuillotineNesting(
        [{ id: 'p1', lengthMm: 3000, widthMm: 100, grainVector: 'vertical' }],
        sheet,
      ),
    ).toThrow(/grain|exceeds sheet/i);
  });

  it('produces non-overlapping placements on same sheet', () => {
    const result = runGuillotineNesting(
      [
        { id: 'a', lengthMm: 400, widthMm: 300, grainVector: null },
        { id: 'b', lengthMm: 400, widthMm: 300, grainVector: null },
        { id: 'c', lengthMm: 400, widthMm: 300, grainVector: null },
      ],
      sheet,
    );

    const onSheet0 = result.placements.filter((p) => p.sheetIndex === 0);
    for (let i = 0; i < onSheet0.length; i++) {
      for (let j = i + 1; j < onSheet0.length; j++) {
        const a = onSheet0[i]!;
        const b = onSheet0[j]!;
        const overlapX = a.xMm < b.xMm + b.placedLengthMm && b.xMm < a.xMm + a.placedLengthMm;
        const overlapY = a.yMm < b.yMm + b.placedWidthMm && b.yMm < a.yMm + a.placedWidthMm;
        expect(overlapX && overlapY).toBe(false);
      }
    }
  });
});
