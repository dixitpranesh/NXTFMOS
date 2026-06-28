import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ApiMaterial } from '@fmos/shared-types';
import { useAuthStore } from '@/features/auth/stores/auth-store';
import { listInventory, listMaterials } from '@/features/engineering/services/engineering-api';
import { updateInventory } from '../services/inventory-api';
import { EmptyState } from '@/shared/components/EmptyState';

interface InventoryRow {
  material: ApiMaterial;
  quantity?: number;
  reorderLevel?: number;
}

export function InventoryPage() {
  const token = useAuthStore((s) => s.accessToken);
  const queryClient = useQueryClient();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState('');
  const [reorderLevel, setReorderLevel] = useState('');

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

  const saveMutation = useMutation({
    mutationFn: (materialId: string) =>
      updateInventory(token!, materialId, {
        quantity: Number(quantity),
        reorderLevel: Number(reorderLevel),
      }),
    onSuccess: () => {
      setEditingId(null);
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
    },
  });

  if (materialsQuery.isLoading || inventoryQuery.isLoading) {
    return (
      <div className="flex justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-500 border-t-transparent" />
      </div>
    );
  }

  if (materialsQuery.error || inventoryQuery.error) {
    return <p className="text-red-600">Failed to load inventory.</p>;
  }

  const materials = materialsQuery.data?.materials ?? [];
  const inventoryMap = new Map(
    (inventoryQuery.data?.inventory ?? []).map((row: InventoryRow) => [row.material.id, row]),
  );

  const rows = materials.map((material) => ({
    material,
    inventory: inventoryMap.get(material.id),
  }));

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Inventory Management</h1>
        <p className="text-sm text-slate-600">Track stock levels and reorder thresholds (S-018 / Q-001)</p>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          title="No materials"
          description="Materials appear when panels are generated or manually created."
        />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-2">Material</th>
                <th className="px-4 py-2">Code</th>
                <th className="px-4 py-2">On hand</th>
                <th className="px-4 py-2">Reorder level</th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody>
              {rows.map(({ material, inventory }) => (
                <tr key={material.id} className="border-b border-slate-100">
                  <td className="px-4 py-2">{material.name}</td>
                  <td className="px-4 py-2 text-slate-500">{material.globalMaterial?.code ?? '—'}</td>
                  {editingId === material.id ? (
                    <>
                      <td className="px-4 py-2">
                        <input
                          type="number"
                          min={0}
                          value={quantity}
                          onChange={(e) => setQuantity(e.target.value)}
                          className="w-24 rounded border px-2 py-1"
                        />
                      </td>
                      <td className="px-4 py-2">
                        <input
                          type="number"
                          min={0}
                          value={reorderLevel}
                          onChange={(e) => setReorderLevel(e.target.value)}
                          className="w-24 rounded border px-2 py-1"
                        />
                      </td>
                      <td className="px-4 py-2">
                        <button
                          type="button"
                          onClick={() => saveMutation.mutate(material.id)}
                          className="text-brand-600 hover:underline"
                        >
                          Save
                        </button>
                      </td>
                    </>
                  ) : (
                    <>
                      <td className="px-4 py-2">{inventory?.quantity ?? 0}</td>
                      <td className="px-4 py-2">{inventory?.reorderLevel ?? 0}</td>
                      <td className="px-4 py-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(material.id);
                            setQuantity(String(inventory?.quantity ?? 0));
                            setReorderLevel(String(inventory?.reorderLevel ?? 0));
                          }}
                          className="text-brand-600 hover:underline"
                        >
                          Edit
                        </button>
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
