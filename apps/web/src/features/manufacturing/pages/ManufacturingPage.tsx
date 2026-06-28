import { useState } from 'react';
import { ApiClientError } from '@/shared/lib/api-client';
import { useParams, Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/features/auth/stores/auth-store';
import { useOptimizationStatus } from '../hooks/useOptimizationStatus';
import { SheetLayoutCanvas } from '../components/SheetLayoutCanvas';
import {
  enqueueOptimization,
  exportOptimization,
  getLatestOptimization,
  getOptimizationLayout,
} from '../services/manufacturing-api';

export function ManufacturingPage() {
  const { projectId = '' } = useParams();
  const token = useAuthStore((s) => s.accessToken);
  const queryClient = useQueryClient();
  const [activeRunId, setActiveRunId] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [downloads, setDownloads] = useState<Array<{ type: string; url: string; fileName: string }>>(
    [],
  );

  const { data: latestData, isLoading: latestLoading } = useQuery({
    queryKey: ['optimization-latest', projectId],
    queryFn: () => getLatestOptimization(token!, projectId),
    enabled: !!token && !!projectId,
  });

  const runId = activeRunId ?? latestData?.run?.id ?? null;

  const { data: statusData, isLoading: statusLoading } = useOptimizationStatus(token, runId);

  const layoutQuery = useQuery({
    queryKey: ['optimization-layout', runId],
    queryFn: () => getOptimizationLayout(token!, runId!),
    enabled: !!token && !!runId && statusData?.status === 'completed',
  });

  const optimizeMutation = useMutation({
    mutationFn: () => enqueueOptimization(token!, projectId),
    onSuccess: (data) => {
      setActiveRunId(data.optimizationRunId);
      setExportError(null);
      setDownloads([]);
      void queryClient.invalidateQueries({ queryKey: ['optimization-latest', projectId] });
    },
  });

  const exportMutation = useMutation({
    mutationFn: () => exportOptimization(token!, runId!, 'all'),
    onSuccess: (data) => {
      setExportError(null);
      setDownloads(data.downloads);
    },
    onError: (err: unknown) => {
      const message =
        err instanceof ApiClientError ? (err.detail ?? err.title) : 'Export failed';
      setExportError(message);
      setDownloads([]);
    },
  });

  const status = statusData?.status ?? latestData?.run?.status;
  const isRunning = status === 'pending' || status === 'processing';

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-slate-200 bg-white px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Manufacturing</h2>
            <p className="text-xs text-slate-500">
              Sheet nesting and CNC export · requires approved quote
            </p>
          </div>
          <Link
            to={`/workspace/${projectId}`}
            className="text-sm text-brand-600 hover:text-brand-700"
          >
            ← Back to workspace
          </Link>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-4">
        <div className="mx-auto max-w-4xl space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-sm font-semibold text-slate-900">Optimization</h3>
            <p className="mt-1 text-xs text-slate-500">
              Guillotine nesting runs asynchronously — UI stays responsive (AC-F003-01).
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => optimizeMutation.mutate()}
                disabled={optimizeMutation.isPending || isRunning}
                className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
              >
                {optimizeMutation.isPending ? 'Starting…' : 'Run nesting optimization'}
              </button>

              {latestLoading || (runId && statusLoading && !statusData) ? (
                <span className="text-sm text-slate-500">Loading status…</span>
              ) : runId ? (
                <span className="text-sm text-slate-700">
                  Status:{' '}
                  <strong className="capitalize">{status?.replace(/_/g, ' ') ?? '—'}</strong>
                  {statusData?.wastePct != null && (
                    <> · Waste {statusData.wastePct.toFixed(1)}%</>
                  )}
                </span>
              ) : (
                <span className="text-sm text-slate-500">No optimization runs yet.</span>
              )}
            </div>

            {statusData?.errorMessage && (
              <p className="mt-3 text-sm text-red-600" role="alert">
                {statusData.errorMessage}
              </p>
            )}
          </section>

          {status === 'completed' && (
            <>
              <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <h3 className="text-sm font-semibold text-slate-900">Sheet layout</h3>
                {layoutQuery.isLoading && (
                  <p className="mt-2 text-sm text-slate-500">Loading layout…</p>
                )}
                {layoutQuery.isError && (
                  <p className="mt-2 text-sm text-red-600">Failed to load layout.</p>
                )}
                {layoutQuery.data && (
                  <div className="mt-3">
                    <SheetLayoutCanvas sheets={layoutQuery.data.sheets} />
                  </div>
                )}
              </section>

              <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <h3 className="text-sm font-semibold text-slate-900">CNC export</h3>
                <p className="mt-1 text-xs text-slate-500">
                  Cutlist, edge-band cards, and G-code · blocked without boring points (AC-F007-01).
                </p>

                <button
                  type="button"
                  onClick={() => exportMutation.mutate()}
                  disabled={exportMutation.isPending}
                  className="mt-3 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  {exportMutation.isPending ? 'Generating…' : 'Generate exports'}
                </button>

                {exportError && (
                  <p className="mt-3 text-sm text-red-600" role="alert">
                    {exportError}
                  </p>
                )}

                {downloads.length > 0 && (
                  <ul className="mt-3 space-y-2">
                    {downloads.map((d) => (
                      <li key={d.type}>
                        <a
                          href={d.url}
                          className="text-sm text-brand-600 hover:underline"
                          download={d.fileName}
                        >
                          Download {d.type} ({d.fileName})
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
