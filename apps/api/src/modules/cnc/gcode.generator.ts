import { DEFAULT_MACHINE_PROFILE } from '@fmos/shared-constants';

export interface GcodePanelInput {
  panelId: string;
  panelRole: string;
  sheetIndex: number;
  xMm: number;
  yMm: number;
  lengthMm: number;
  widthMm: number;
  thicknessMm: number;
  boringPoints: Array<{ x: number; y: number; diameter: number; type: string }>;
}

/** Generic router profile — GAP-01 full machine profiles deferred to stakeholder sign-off */
export function generateGcode(
  panels: GcodePanelInput[],
  machineProfile = DEFAULT_MACHINE_PROFILE,
): string {
  const lines: string[] = [
    `; FMOS CNC Export`,
    `; Machine profile: ${machineProfile}`,
    `; Generated: ${new Date().toISOString()}`,
    'G21 ; mm units',
    'G90 ; absolute positioning',
    'M3 S18000 ; spindle on',
  ];

  for (const panel of panels) {
    lines.push(
      `; Panel ${panel.panelRole} (${panel.panelId}) sheet ${panel.sheetIndex}`,
      `G0 X${panel.xMm.toFixed(2)} Y${panel.yMm.toFixed(2)}`,
    );

    for (const point of panel.boringPoints) {
      const absX = panel.xMm + point.x;
      const absY = panel.yMm + point.y;
      lines.push(
        `G0 X${absX.toFixed(2)} Y${absY.toFixed(2)}`,
        `G1 Z-${Math.min(panel.thicknessMm, 18).toFixed(2)} F800`,
        `G0 Z5`,
      );
    }

    lines.push(
      `; Rectangular cut outline`,
      `G0 X${panel.xMm.toFixed(2)} Y${panel.yMm.toFixed(2)}`,
      `G1 X${(panel.xMm + panel.lengthMm).toFixed(2)} Y${panel.yMm.toFixed(2)} F1200`,
      `G1 X${(panel.xMm + panel.lengthMm).toFixed(2)} Y${(panel.yMm + panel.widthMm).toFixed(2)}`,
      `G1 X${panel.xMm.toFixed(2)} Y${(panel.yMm + panel.widthMm).toFixed(2)}`,
      `G1 X${panel.xMm.toFixed(2)} Y${panel.yMm.toFixed(2)}`,
    );
  }

  lines.push('M5', 'M30');
  return lines.join('\n');
}
