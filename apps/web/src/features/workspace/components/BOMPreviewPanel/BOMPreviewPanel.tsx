import type { ApiBom, BomLineItem } from '@fmos/shared-types';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/features/auth/stores/auth-store';
import {
  compareBomPreview,
  getProjectBom,
  hashPreviewLineItems,
} from '@/features/engineering/services/engineering-api';

interface BOMPreviewPanelProps {
  projectId: string;
}

export function BOMPreviewPanel({ projectId }: BOMPreviewPanelProps) {
  const token = useAuthStore((s) => s.accessToken);

  const { data, isLoading, error, refetch } = useQuery<ApiBom>({
    queryKey: ['project-bom', projectId],
    queryFn: () => getProjectBom(token!, projectId),
    enabled: !!token && !!projectId,
  });

  const compareMutation = useMutation({
    mutationFn: async () => {
      if (!data) throw new Error('No BOM');
      const previewHash = await hashPreviewLineItems(
        data.lineItems.map((i: BomLineItem) => ({
          referenceId: i.referenceId,
          lineCost: i.lineCost,
        })),
      );
      return compareBomPreview(token!, projectId, {
        previewHash,
        previewLineItems: data.lineItems.map((i: BomLineItem) => ({
          itemType: i.itemType,
          referenceId: i.referenceId,
          quantity: i.quantity,
          lineCost: i.lineCost,
        })),
      });
    },
  });

  if (isLoading) {
    return <div className="p-3 text-xs text-slate-500">Loading BOM preview…</div>;
  }

  if (error) {
    return <div className="p-3 text-xs text-red-600">Failed to load BOM.</div>;
  }

  if (!data || data.lineItems.length === 0) {
    return (
      <div className="p-3 text-xs text-slate-500">
        No BOM line items. Generate panels for modules first.
      </div>
    );
  }

  return (
    <div className="space-y-2 p-3">
      <div className="rounded bg-amber-50 px-2 py-1 text-xs text-amber-800">
        Diagnostic preview only — server BOM is financial source of truth (BR-054).
      </div>
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div>
          <span className="text-slate-500">Taxable</span>
          <p className="font-medium">₹{data.taxableValue.toFixed(2)}</p>
        </div>
        <div>
          <span className="text-slate-500">CGST / SGST</span>
          <p className="font-medium">
            ₹{data.cgst.toFixed(2)} / ₹{data.sgst.toFixed(2)}
          </p>
        </div>
      </div>
      <p className="text-xs text-slate-500">{data.lineItems.length} line items</p>
      <button
        type="button"
        onClick={() => compareMutation.mutate()}
        className="rounded border border-slate-300 px-2 py-1 text-xs hover:bg-slate-50"
      >
        {compareMutation.isPending ? 'Comparing…' : 'Compare with server'}
      </button>
      {compareMutation.data && (
        <p className={`text-xs ${compareMutation.data.hasDiscrepancy ? 'text-red-600' : 'text-green-700'}`}>
          {compareMutation.data.hasDiscrepancy ? 'Discrepancy logged' : 'Preview matches server'}
        </p>
      )}
      <button type="button" onClick={() => refetch()} className="text-xs text-brand-600">
        Refresh
      </button>
    </div>
  );
}
