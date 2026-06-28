export interface NestingPanelInput {
  id: string;
  lengthMm: number;
  widthMm: number;
  grainVector: string | null;
}

export interface NestingSheetConfig {
  lengthMm: number;
  widthMm: number;
  kerfMm: number;
}

export interface PlacedPanel {
  panelId: string;
  sheetIndex: number;
  xMm: number;
  yMm: number;
  rotated: boolean;
  placedLengthMm: number;
  placedWidthMm: number;
}

export interface GuillotineResult {
  placements: PlacedPanel[];
  wastePct: number;
  sheetCount: number;
}

interface FreeRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface SheetState {
  index: number;
  freeRects: FreeRect[];
}

function panelArea(p: NestingPanelInput): number {
  return p.lengthMm * p.widthMm;
}

function withKerf(length: number, width: number, kerf: number) {
  return { length: length + kerf, width: width + kerf };
}

function grainAllowsRotation(
  grain: string | null,
  placedLength: number,
  placedWidth: number,
  sheetLength: number,
  sheetWidth: number,
): boolean {
  if (!grain) {
    return true;
  }
  const lengthAlongSheet = placedLength <= sheetLength && placedWidth <= sheetWidth;
  if (grain === 'vertical') {
    return placedLength <= sheetLength;
  }
  if (grain === 'horizontal') {
    return placedWidth <= sheetLength || placedLength <= sheetWidth;
  }
  return lengthAlongSheet;
}

function tryPlace(
  rect: FreeRect,
  length: number,
  width: number,
): { x: number; y: number; length: number; width: number; rotated: boolean } | null {
  const orientations = [
    { length, width, rotated: false },
    { length: width, width: length, rotated: true },
  ];

  for (const o of orientations) {
    if (o.length <= rect.width && o.width <= rect.height) {
      return { x: rect.x, y: rect.y, ...o };
    }
  }
  return null;
}

function splitGuillotine(free: FreeRect, placedLength: number, placedWidth: number): FreeRect[] {
  const right: FreeRect = {
    x: free.x + placedLength,
    y: free.y,
    width: free.width - placedLength,
    height: placedWidth,
  };
  const bottom: FreeRect = {
    x: free.x,
    y: free.y + placedWidth,
    width: free.width,
    height: free.height - placedWidth,
  };
  const result: FreeRect[] = [];
  if (right.width > 0 && right.height > 0) {
    result.push(right);
  }
  if (bottom.width > 0 && bottom.height > 0) {
    result.push(bottom);
  }
  return result;
}

function scoreRect(rect: FreeRect, length: number, width: number): number {
  const waste = rect.width * rect.height - length * width;
  return waste;
}

/**
 * Guillotine nesting — REQ-NST-004, REQ-NST-005.
 * ILP mode deferred per implementation plan (C-04).
 */
export function runGuillotineNesting(
  panels: NestingPanelInput[],
  config: NestingSheetConfig,
): GuillotineResult {
  const sorted = [...panels].sort((a, b) => panelArea(b) - panelArea(a));
  const sheets: SheetState[] = [];
  const placements: PlacedPanel[] = [];
  let totalPanelArea = 0;

  for (const panel of sorted) {
    totalPanelArea += panel.lengthMm * panel.widthMm;
    const padded = withKerf(panel.lengthMm, panel.widthMm, config.kerfMm);

    let placed = false;

    for (const sheet of sheets) {
      let bestIdx = -1;
      let bestScore = Number.POSITIVE_INFINITY;
      let bestPlacement: PlacedPanel | null = null;
      let bestSplits: FreeRect[] = [];

      for (let i = 0; i < sheet.freeRects.length; i++) {
        const rect = sheet.freeRects[i]!;
        const attempt = tryPlace(rect, padded.length, padded.width);
        if (!attempt) {
          continue;
        }
        if (
          !grainAllowsRotation(
            panel.grainVector,
            attempt.length,
            attempt.width,
            config.lengthMm,
            config.widthMm,
          )
        ) {
          continue;
        }

        const score = scoreRect(rect, attempt.length, attempt.width);
        if (score < bestScore) {
          bestScore = score;
          bestIdx = i;
          bestPlacement = {
            panelId: panel.id,
            sheetIndex: sheet.index,
            xMm: attempt.x,
            yMm: attempt.y,
            rotated: attempt.rotated,
            placedLengthMm: attempt.length,
            placedWidthMm: attempt.width,
          };
          bestSplits = splitGuillotine(rect, attempt.length, attempt.width);
        }
      }

      if (bestPlacement && bestIdx >= 0) {
        sheet.freeRects.splice(bestIdx, 1, ...bestSplits);
        placements.push(bestPlacement);
        placed = true;
        break;
      }
    }

    if (!placed) {
      const sheetIndex = sheets.length;
      const newSheet: SheetState = {
        index: sheetIndex,
        freeRects: [{ x: 0, y: 0, width: config.lengthMm, height: config.widthMm }],
      };
      sheets.push(newSheet);

      const rect = newSheet.freeRects[0]!;
      const attempt = tryPlace(rect, padded.length, padded.width);
      if (!attempt) {
        throw new Error(`Panel ${panel.id} exceeds sheet dimensions`);
      }
      if (
        !grainAllowsRotation(
          panel.grainVector,
          attempt.length,
          attempt.width,
          config.lengthMm,
          config.widthMm,
        )
      ) {
        throw new Error(`Panel ${panel.id} violates grain constraints`);
      }

      newSheet.freeRects = splitGuillotine(rect, attempt.length, attempt.width);
      placements.push({
        panelId: panel.id,
        sheetIndex,
        xMm: attempt.x,
        yMm: attempt.y,
        rotated: attempt.rotated,
        placedLengthMm: attempt.length,
        placedWidthMm: attempt.width,
      });
    }
  }

  const sheetCount = Math.max(1, sheets.length);
  const totalSheetArea = sheetCount * config.lengthMm * config.widthMm;
  const wastePct =
    totalSheetArea > 0 ? Math.round((1 - totalPanelArea / totalSheetArea) * 10000) / 100 : 0;

  return { placements, wastePct, sheetCount };
}
