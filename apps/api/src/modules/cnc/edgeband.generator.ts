export interface EdgeBandCard {
  materialName: string;
  totalLengthMm: number;
  edges: Array<{
    panelId: string;
    panelRole: string;
    edge: string;
    lengthMm: number;
  }>;
}

export function generateEdgeBandCards(
  panels: Array<{
    id: string;
    panelRole: string;
    lengthMm: { toNumber(): number };
    widthMm: { toNumber(): number };
    edgeBand: unknown;
    material: { name: string; global: { name: string } | null } | null;
  }>,
): EdgeBandCard[] {
  const byMaterial = new Map<string, EdgeBandCard>();

  for (const panel of panels) {
    const edgeBand = (panel.edgeBand as Record<string, boolean>) ?? {};
    const materialName = panel.material?.name ?? panel.material?.global?.name ?? 'Unassigned';

    for (const [edge, required] of Object.entries(edgeBand)) {
      if (!required) {
        continue;
      }

      const lengthMm =
        edge === 'top' || edge === 'bottom'
          ? panel.lengthMm.toNumber()
          : panel.widthMm.toNumber();

      const card = byMaterial.get(materialName) ?? {
        materialName,
        totalLengthMm: 0,
        edges: [],
      };

      card.edges.push({
        panelId: panel.id,
        panelRole: panel.panelRole,
        edge,
        lengthMm,
      });
      card.totalLengthMm += lengthMm;
      byMaterial.set(materialName, card);
    }
  }

  return [...byMaterial.values()];
}

export function edgeBandToJson(cards: EdgeBandCard[]): string {
  return JSON.stringify({ cards, generatedAt: new Date().toISOString() }, null, 2);
}
