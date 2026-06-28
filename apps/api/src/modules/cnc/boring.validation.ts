export interface PanelBoringValidation {
  panelId: string;
  panelRole: string;
  passed: boolean;
  message?: string;
}

export interface BoringValidationResult {
  passed: boolean;
  panels: PanelBoringValidation[];
}

export function validateBoringPoints(
  panels: Array<{
    id: string;
    panelRole: string;
    boringPoints: unknown;
  }>,
): BoringValidationResult {
  const results = panels.map((panel) => {
    const points = Array.isArray(panel.boringPoints) ? panel.boringPoints : [];
    const passed = points.length > 0;
    return {
      panelId: panel.id,
      panelRole: panel.panelRole,
      passed,
      message: passed ? undefined : 'Missing boring anchor or fastener points',
    };
  });

  return {
    passed: results.every((r) => r.passed),
    panels: results,
  };
}
