import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/features/auth/stores/auth-store';
import {
  downloadGdprExport,
  getGdprJob,
  scheduleGdprErasure,
  startGdprExport,
} from '../services/gdpr-api';

export function DataExportPage() {
  const token = useAuthStore((s) => s.accessToken);
  const [jobId, setJobId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const jobQuery = useQuery({
    queryKey: ['gdpr-job', jobId],
    queryFn: () => getGdprJob(token!, jobId!),
    enabled: !!token && !!jobId,
    refetchInterval: (query) =>
      query.state.data?.job.status === 'completed' || query.state.data?.job.status === 'failed'
        ? false
        : 2000,
  });

  const exportMutation = useMutation({
    mutationFn: () => startGdprExport(token!),
    onSuccess: (result) => {
      setJobId(result.job.id);
      setMessage('Export started. Your download will be ready shortly.');
    },
  });

  const downloadMutation = useMutation({
    mutationFn: () => downloadGdprExport(token!, jobId!),
    onSuccess: ({ blob, fileName }) => {
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = fileName;
      anchor.click();
      URL.revokeObjectURL(url);
    },
  });

  const erasureMutation = useMutation({
    mutationFn: () => scheduleGdprErasure(token!),
    onSuccess: () => setMessage('Organization erasure scheduled. Your account will be deactivated.'),
  });

  const job = jobQuery.data?.job;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">Data export (GDPR)</h2>
        <p className="text-sm text-slate-600">
          Download a complete copy of your organization data (NFR-CMP-001)
        </p>
      </div>

      {message && <p className="text-sm text-green-700">{message}</p>}

      <div className="rounded-lg border border-slate-200 p-4">
        <button
          type="button"
          onClick={() => exportMutation.mutate()}
          disabled={exportMutation.isPending}
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
        >
          Request data export
        </button>

        {job && (
          <div className="mt-4 space-y-2 text-sm">
            <p>
              Status: <span className="font-medium">{job.status}</span>
            </p>
            {job.errorMessage && <p className="text-red-600">{job.errorMessage}</p>}
            {job.status === 'completed' && (
              <button
                type="button"
                onClick={() => downloadMutation.mutate()}
                disabled={downloadMutation.isPending}
                className="rounded-lg border border-brand-600 px-4 py-2 text-sm font-semibold text-brand-700"
              >
                Download export
              </button>
            )}
            {job.expiresAt && (
              <p className="text-xs text-slate-500">
                Expires {new Date(job.expiresAt).toLocaleString()}
              </p>
            )}
          </div>
        )}
      </div>

      <div className="rounded-lg border border-red-200 bg-red-50 p-4">
        <h3 className="font-semibold text-red-900">Account erasure</h3>
        <p className="mt-1 text-sm text-red-800">
          Permanently delete your organization. Requires an inactive subscription (NFR-CMP-002).
        </p>
        <button
          type="button"
          onClick={() => {
            if (window.confirm('This will schedule deletion of all organization data. Continue?')) {
              erasureMutation.mutate();
            }
          }}
          disabled={erasureMutation.isPending}
          className="mt-3 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
        >
          Request erasure
        </button>
        {erasureMutation.error && (
          <p className="mt-2 text-sm text-red-700">
            {(erasureMutation.error as Error).message}
          </p>
        )}
      </div>
    </div>
  );
}
