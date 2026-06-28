import type { ApiCutlistItem } from '@fmos/shared-types';

export interface CutlistRow {
  panelId: string;
  panelRole: string;
  sheetIndex: number;
  cutSequence: number;
  lengthMm: number;
  widthMm: number;
  thicknessMm: number;
  materialName: string | null;
}

export function generateCutlistRows(
  layoutItems: Array<{
    sheetIndex: number;
    panel: {
      id: string;
      panelRole: string;
      lengthMm: { toNumber(): number };
      widthMm: { toNumber(): number };
      thicknessMm: { toNumber(): number };
      material: { name: string; global: { name: string } | null } | null;
    };
  }>,
): CutlistRow[] {
  const sorted = [...layoutItems].sort((a, b) => {
    if (a.sheetIndex !== b.sheetIndex) {
      return a.sheetIndex - b.sheetIndex;
    }
    return a.panel.panelRole.localeCompare(b.panel.panelRole);
  });

  return sorted.map((item, index) => ({
    panelId: item.panel.id,
    panelRole: item.panel.panelRole,
    sheetIndex: item.sheetIndex,
    cutSequence: index + 1,
    lengthMm: item.panel.lengthMm.toNumber(),
    widthMm: item.panel.widthMm.toNumber(),
    thicknessMm: item.panel.thicknessMm.toNumber(),
    materialName: item.panel.material?.name ?? item.panel.material?.global?.name ?? null,
  }));
}

export function cutlistToCsv(rows: CutlistRow[]): string {
  const header = 'Sheet,Sequence,PanelRole,LengthMm,WidthMm,ThicknessMm,Material,PanelId';
  const lines = rows.map(
    (r) =>
      `${r.sheetIndex},${r.cutSequence},${r.panelRole},${r.lengthMm},${r.widthMm},${r.thicknessMm},${r.materialName ?? ''},${r.panelId}`,
  );
  return [header, ...lines].join('\n');
}

export function toApiCutlistItems(
  rows: CutlistRow[],
  ids: string[],
): ApiCutlistItem[] {
  return rows.map((r, i) => ({
    id: ids[i] ?? r.panelId,
    panelId: r.panelId,
    panelRole: r.panelRole,
    sheetIndex: r.sheetIndex,
    cutSequence: r.cutSequence,
    lengthMm: r.lengthMm,
    widthMm: r.widthMm,
    thicknessMm: r.thicknessMm,
    materialName: r.materialName,
  }));
}
