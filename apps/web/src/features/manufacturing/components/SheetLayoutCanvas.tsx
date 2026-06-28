import type { ApiSheetLayout } from '@fmos/shared-types';

interface SheetLayoutCanvasProps {
  sheets: ApiSheetLayout[];
}

export function SheetLayoutCanvas({ sheets }: SheetLayoutCanvasProps) {
  if (sheets.length === 0) {
    return <p className="text-sm text-slate-500">No layout data.</p>;
  }

  return (
    <div className="space-y-4">
      {sheets.map((sheet) => {
        const scale = Math.min(280 / sheet.lengthMm, 140 / sheet.widthMm);
        const width = sheet.lengthMm * scale;
        const height = sheet.widthMm * scale;

        return (
          <div key={sheet.index} className="rounded-lg border border-slate-200 bg-white p-3">
            <p className="mb-2 text-xs font-medium text-slate-700">
              Sheet {sheet.index + 1} · {sheet.lengthMm}×{sheet.widthMm} mm ·{' '}
              {sheet.items.length} panels
            </p>
            <div
              className="relative border border-slate-300 bg-slate-50"
              style={{ width, height }}
              role="img"
              aria-label={`Sheet ${sheet.index + 1} layout`}
            >
              {sheet.items.map((item) => (
                <div
                  key={item.id}
                  className="absolute border border-brand-600 bg-brand-100/80 text-[9px] text-brand-900"
                  style={{
                    left: item.xMm * scale,
                    top: item.yMm * scale,
                    width: item.lengthMm * scale,
                    height: item.widthMm * scale,
                  }}
                  title={`${item.panelRole}${item.rotated ? ' (rotated)' : ''}`}
                >
                  <span className="block truncate px-0.5">{item.panelRole}</span>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
