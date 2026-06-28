import type { ApiLaminate } from '@fmos/shared-types';
import { LaminatePicker } from './LaminatePicker';
import { useLaminate } from '../hooks/useLaminates';

export interface LaminateDetailsPanelProps {
  laminateId: string | null;
}

export function LaminateDetailsPanel({ laminateId }: LaminateDetailsPanelProps) {
  const { data: laminate, isLoading } = useLaminate(laminateId);

  if (!laminateId) return null;
  if (isLoading) return <p className="text-xs text-slate-500">Loading laminate details…</p>;
  if (!laminate) return <p className="text-xs text-red-600">Laminate not found.</p>;

  return (
    <div className="rounded border border-slate-200 bg-slate-50 p-3 text-sm">
      <div className="flex gap-3">
        <img
          src={laminate.primaryImageUrl}
          alt={laminate.name}
          className="h-20 w-20 rounded object-cover"
        />
        <div className="min-w-0 flex-1 space-y-1">
          <div className="font-medium text-slate-900">{laminate.name}</div>
          <div className="text-xs text-slate-600">Code: {laminate.code}</div>
          <div className="text-xs text-slate-600">Brand: {laminate.brand}</div>
          {laminate.finishType && (
            <div className="text-xs text-slate-600">Finish: {laminate.finishType}</div>
          )}
          <div className="text-xs text-slate-400">ID: {laminate.id}</div>
        </div>
      </div>
      {laminate.images.length > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto">
          {laminate.imageUrls.map((url, i) => (
            <img
              key={url}
              src={url}
              alt={`${laminate.name} preview ${i + 1}`}
              className="h-12 w-12 shrink-0 rounded object-cover"
            />
          ))}
        </div>
      )}
    </div>
  );
}

export interface ModuleLaminateFieldProps {
  laminateId: string | null;
  disabled?: boolean;
  onSelect: (laminate: ApiLaminate | null) => void;
}

export function ModuleLaminateField({ laminateId, disabled, onSelect }: ModuleLaminateFieldProps) {
  return (
    <div className="col-span-2 space-y-2">
      <span className="text-slate-600">Laminate</span>
      <LaminatePicker value={laminateId} onChange={onSelect} disabled={disabled} />
      <LaminateDetailsPanel laminateId={laminateId} />
    </div>
  );
}
