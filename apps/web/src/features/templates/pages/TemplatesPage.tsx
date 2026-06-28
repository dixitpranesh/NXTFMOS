import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FURNITURE_TYPES } from '@fmos/shared-constants';
import { useAuthStore } from '@/features/auth/stores/auth-store';
import { EmptyState } from '@/shared/components/EmptyState';
import { createTemplate, deleteTemplate, listTemplates } from '../services/templates-api';

export function TemplatesPage() {
  const token = useAuthStore((s) => s.accessToken);
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [furnitureType, setFurnitureType] = useState<(typeof FURNITURE_TYPES)[number]>('base_cabinet');

  const templatesQuery = useQuery({
    queryKey: ['templates'],
    queryFn: () => listTemplates(token!),
    enabled: !!token,
  });

  const createMutation = useMutation({
    mutationFn: () =>
      createTemplate(token!, {
        name,
        description: description || undefined,
        furnitureType,
        items: [
          {
            nodeType: 'module',
            geometry: { offsetMm: 0, widthMm: 600, heightMm: 720, depthMm: 560 },
            metadata: { furnitureType },
            sortOrder: 0,
          },
        ],
      }),
    onSuccess: () => {
      setName('');
      setDescription('');
      queryClient.invalidateQueries({ queryKey: ['templates'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteTemplate(token!, id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['templates'] }),
  });

  if (templatesQuery.isLoading) {
    return (
      <div className="flex justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-500 border-t-transparent" />
      </div>
    );
  }

  if (templatesQuery.error) {
    return <p className="text-red-600">Failed to load templates.</p>;
  }

  const templates = templatesQuery.data?.items ?? [];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Templates Library</h1>
        <p className="text-sm text-slate-600">Reusable module layouts for faster project setup (F-011)</p>
      </div>

      <form
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6"
        onSubmit={(e) => {
          e.preventDefault();
          createMutation.mutate();
        }}
      >
        <h2 className="font-semibold text-slate-900">Create template</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="tplName" className="block text-sm font-medium text-slate-700">
              Name
            </label>
            <input
              id="tplName"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"
              required
            />
          </div>
          <div>
            <label htmlFor="furnitureType" className="block text-sm font-medium text-slate-700">
              Furniture type
            </label>
            <select
              id="furnitureType"
              value={furnitureType}
              onChange={(e) => setFurnitureType(e.target.value as (typeof FURNITURE_TYPES)[number])}
              className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"
            >
              {FURNITURE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label htmlFor="tplDesc" className="block text-sm font-medium text-slate-700">
            Description
          </label>
          <textarea
            id="tplDesc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"
          />
        </div>
        <button
          type="submit"
          disabled={createMutation.isPending || !name.trim()}
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
        >
          Save template
        </button>
      </form>

      {templates.length === 0 ? (
        <EmptyState
          title="No templates yet"
          description="Create a template from a standard module configuration."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {templates.map((tpl) => (
            <article key={tpl.id} className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="font-semibold text-slate-900">{tpl.name}</h3>
              <p className="mt-1 text-sm text-slate-600">{tpl.description ?? 'No description'}</p>
              <p className="mt-2 text-xs text-slate-500">
                {tpl.furnitureType} · {tpl.items.length} item(s) · Updated{' '}
                {new Date(tpl.updatedAt).toLocaleDateString()}
              </p>
              <button
                type="button"
                onClick={() => deleteMutation.mutate(tpl.id)}
                className="mt-4 text-sm text-red-600 hover:underline"
              >
                Delete
              </button>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
