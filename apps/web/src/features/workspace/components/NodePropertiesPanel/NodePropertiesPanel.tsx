import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import type { ApiLaminate, ApiSpatialNode } from '@fmos/shared-types';
import { useDebounceSave } from '../../hooks/useDebounceSave';
import { ModuleLaminateField } from '@/features/laminates/components/LaminateDetailsPanel';

interface NodePropertiesPanelProps {
  projectId: string;
  node: ApiSpatialNode | null;
  editLocked: boolean;
}

export function NodePropertiesPanel({ projectId, node, editLocked }: NodePropertiesPanelProps) {
  const { scheduleSave, isSaving } = useDebounceSave(projectId);
  const { register, reset, watch } = useForm({ values: node?.geometry ?? {} });

  useEffect(() => {
    if (node) reset(node.geometry);
  }, [node, reset]);

  useEffect(() => {
    if (!node || editLocked) return;
    const subscription = watch((geometry) => {
      scheduleSave(node.id, {
        version: node.version,
        geometry: geometry as Record<string, unknown>,
      });
    });
    return () => subscription.unsubscribe();
  }, [watch, node, editLocked, scheduleSave]);

  const laminateId =
    node?.nodeType === 'module' && node.metadata && typeof node.metadata.laminateId === 'string'
      ? node.metadata.laminateId
      : null;

  const handleLaminateSelect = (laminate: ApiLaminate | null) => {
    if (!node || editLocked) return;
    const metadata = { ...(node.metadata ?? {}) };
    if (laminate) {
      metadata.laminateId = laminate.id;
      metadata.textureUrl = laminate.textureUrl;
      metadata.laminateCode = laminate.code;
      metadata.primaryImagePath = laminate.primaryImagePath;
    } else {
      delete metadata.laminateId;
      delete metadata.textureUrl;
      delete metadata.laminateCode;
      delete metadata.primaryImagePath;
    }
    scheduleSave(node.id, { version: node.version, metadata });
  };

  if (!node) {
    return (
      <div className="p-4 text-sm text-slate-500">
        Select a node in the hierarchy or canvas to edit properties.
      </div>
    );
  }

  return (
    <div className="space-y-4 p-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold capitalize text-slate-900">{node.nodeType} properties</h3>
        {isSaving && <span className="text-xs text-slate-500">Saving…</span>}
      </div>

      {editLocked && (
        <div className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Project is locked for editing.
        </div>
      )}

      {node.nodeType === 'wall' && (
        <div className="grid grid-cols-2 gap-3 text-sm">
          <label className="space-y-1">
            <span className="text-slate-600">Start X (mm)</span>
            <input type="number" className="w-full rounded border px-2 py-1" disabled={editLocked} {...register('start.x', { valueAsNumber: true })} />
          </label>
          <label className="space-y-1">
            <span className="text-slate-600">Start Y (mm)</span>
            <input type="number" className="w-full rounded border px-2 py-1" disabled={editLocked} {...register('start.y', { valueAsNumber: true })} />
          </label>
          <label className="space-y-1">
            <span className="text-slate-600">End X (mm)</span>
            <input type="number" className="w-full rounded border px-2 py-1" disabled={editLocked} {...register('end.x', { valueAsNumber: true })} />
          </label>
          <label className="space-y-1">
            <span className="text-slate-600">End Y (mm)</span>
            <input type="number" className="w-full rounded border px-2 py-1" disabled={editLocked} {...register('end.y', { valueAsNumber: true })} />
          </label>
          <label className="col-span-2 space-y-1">
            <span className="text-slate-600">Thickness (mm)</span>
            <input type="number" className="w-full rounded border px-2 py-1" disabled={editLocked} {...register('thicknessMm', { valueAsNumber: true })} />
          </label>
        </div>
      )}

      {node.nodeType === 'module' && (
        <div className="grid grid-cols-2 gap-3 text-sm">
          <label className="space-y-1">
            <span className="text-slate-600">Offset (mm)</span>
            <input type="number" className="w-full rounded border px-2 py-1" disabled={editLocked} {...register('offsetMm', { valueAsNumber: true })} />
          </label>
          <label className="space-y-1">
            <span className="text-slate-600">Width (mm)</span>
            <input type="number" className="w-full rounded border px-2 py-1" disabled={editLocked} {...register('widthMm', { valueAsNumber: true })} />
          </label>
          <label className="space-y-1">
            <span className="text-slate-600">Height (mm)</span>
            <input type="number" className="w-full rounded border px-2 py-1" disabled={editLocked} {...register('heightMm', { valueAsNumber: true })} />
          </label>
          <label className="space-y-1">
            <span className="text-slate-600">Depth (mm)</span>
            <input type="number" className="w-full rounded border px-2 py-1" disabled={editLocked} {...register('depthMm', { valueAsNumber: true })} />
          </label>
          <ModuleLaminateField
            laminateId={laminateId}
            disabled={editLocked}
            onSelect={handleLaminateSelect}
          />
          <div className="col-span-2 text-xs text-slate-500">
            attachment_ref_v3: {node.attachmentRefV3}
          </div>
        </div>
      )}

      {(node.nodeType === 'building' || node.nodeType === 'floor' || node.nodeType === 'room') && (
        <label className="block space-y-1 text-sm">
          <span className="text-slate-600">Label</span>
          <input type="text" className="w-full rounded border px-2 py-1" disabled={editLocked} {...register('label')} />
        </label>
      )}

      <div className="text-xs text-slate-400">Version: {node.version}</div>
    </div>
  );
}
