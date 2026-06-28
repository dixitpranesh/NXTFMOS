import { useQuery } from '@tanstack/react-query';
import type { ApiSpatialNode } from '@fmos/shared-types';
import { useAuthStore } from '@/features/auth/stores/auth-store';
import { getModulePanels } from '@/features/engineering/services/engineering-api';
import type { ApiPanel } from '@fmos/shared-types';

interface PanelInspectorProps {
  module: ApiSpatialNode | null;
}

export function PanelInspector({ module }: PanelInspectorProps) {
  const token = useAuthStore((s) => s.accessToken);

  const { data, isLoading, error } = useQuery({
    queryKey: ['module-panels', module?.id],
    queryFn: () => getModulePanels(token!, module!.id),
    enabled: !!token && !!module && module.nodeType === 'module',
  });

  if (!module || module.nodeType !== 'module') {
    return (
      <div className="p-3 text-xs text-slate-500">Select a module to inspect generated panels.</div>
    );
  }

  if (isLoading) {
    return <div className="p-3 text-xs text-slate-500">Loading panels…</div>;
  }

  if (error) {
    return <div className="p-3 text-xs text-red-600">Failed to load panels.</div>;
  }

  const panels = data?.panels ?? [];

  if (panels.length === 0) {
    return (
      <div className="p-3 text-xs text-slate-500">
        No panels yet. Save the module to trigger server generation.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead className="border-b bg-slate-50 text-slate-600">
          <tr>
            <th className="px-2 py-1.5">Role</th>
            <th className="px-2 py-1.5">L×W×T</th>
            <th className="px-2 py-1.5">Material</th>
          </tr>
        </thead>
        <tbody>
          {panels.map((p: ApiPanel) => (
            <tr key={p.id} className="border-b border-slate-100">
              <td className="px-2 py-1.5 capitalize">{p.panelRole}</td>
              <td className="px-2 py-1.5">
                {p.lengthMm}×{p.widthMm}×{p.thicknessMm}
              </td>
              <td className="px-2 py-1.5">{p.materialId ? '✓' : '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
