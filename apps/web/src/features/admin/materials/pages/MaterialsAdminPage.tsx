import { useQuery } from '@tanstack/react-query';
import type { ApiMaterial } from '@fmos/shared-types';
import { useAuthStore } from '@/features/auth/stores/auth-store';
import { listInventory, listMaterials } from '@/features/engineering/services/engineering-api';
import { EmptyState } from '@/shared/components/EmptyState';

export function MaterialsAdminPage() {
  const token = useAuthStore((s) => s.accessToken);

  const materialsQuery = useQuery({
    queryKey: ['materials'],
    queryFn: () => listMaterials(token!),
    enabled: !!token,
  });

  const inventoryQuery = useQuery({
    queryKey: ['inventory'],
    queryFn: () => listInventory(token!),
    enabled: !!token,
  });

  if (materialsQuery.isLoading) {
    return (
      <div className="flex justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-500 border-t-transparent" />
      </div>
    );
  }

  if (materialsQuery.error) {
    return <p className="text-red-600">Failed to load materials.</p>;
  }

  const materials = materialsQuery.data?.materials ?? [];
  const inventory = inventoryQuery.data?.inventory ?? [];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Materials & Inventory</h1>
        <p className="text-sm text-slate-600">Tenant materials with global catalog resolution (F-002)</p>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-4 py-3">
          <h2 className="font-semibold text-slate-900">Materials</h2>
        </div>
        {materials.length === 0 ? (
          <EmptyState
            title="No materials"
            description="Materials are auto-provisioned when panels are generated."
          />
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-2">Name</th>
                <th className="px-4 py-2">Code</th>
                <th className="px-4 py-2">Rate (₹)</th>
              </tr>
            </thead>
            <tbody>
              {materials.map((m: ApiMaterial) => (
                <tr key={m.id} className="border-b border-slate-100">
                  <td className="px-4 py-2">{m.name}</td>
                  <td className="px-4 py-2 text-slate-500">{m.globalMaterial?.code ?? '—'}</td>
                  <td className="px-4 py-2">{m.effectiveRate.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="rounded-lg border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-4 py-3">
          <h2 className="font-semibold text-slate-900">Inventory (Q-001)</h2>
        </div>
        {inventory.length === 0 ? (
          <p className="p-4 text-sm text-slate-500">No inventory records yet.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-2">Material</th>
                <th className="px-4 py-2">Qty</th>
                <th className="px-4 py-2">Sheet</th>
              </tr>
            </thead>
            <tbody>
              {inventory.map((row) => (
                <tr key={row.materialId as string} className="border-b border-slate-100">
                  <td className="px-4 py-2">{(row.material as { name: string }).name}</td>
                  <td className="px-4 py-2">{row.quantity as number}</td>
                  <td className="px-4 py-2">
                    {row.sheetLength as number}×{row.sheetWidth as number} mm
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
