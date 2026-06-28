import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/features/auth/stores/auth-store';
import { EmptyState } from '@/shared/components/EmptyState';
import { listAuditLog, unlockUser } from '../services/platform-api';

export function PlatformAdminPage() {
  const token = useAuthStore((s) => s.accessToken);
  const [orgFilter, setOrgFilter] = useState('');
  const [unlockUserId, setUnlockUserId] = useState('');
  const [unlockMessage, setUnlockMessage] = useState<string | null>(null);

  const auditQuery = useQuery({
    queryKey: ['platform-audit', orgFilter],
    queryFn: () =>
      listAuditLog(token!, orgFilter.trim() ? { orgId: orgFilter.trim() } : undefined),
    enabled: !!token,
  });

  const unlockMutation = useMutation({
    mutationFn: () => unlockUser(token!, unlockUserId.trim()),
    onSuccess: () => {
      setUnlockMessage('User unlocked successfully.');
      setUnlockUserId('');
      auditQuery.refetch();
    },
    onError: (err: Error) => setUnlockMessage(err.message),
  });

  if (auditQuery.isLoading) {
    return (
      <div className="flex justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-500 border-t-transparent" />
      </div>
    );
  }

  if (auditQuery.error) {
    return <p className="text-red-600">Failed to load platform audit log.</p>;
  }

  const entries = auditQuery.data?.items ?? [];

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Platform Admin</h1>
        <p className="text-sm text-slate-600">System audit log and user lockout overrides (S-016)</p>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="font-semibold text-slate-900">Unlock user</h2>
        <p className="mt-1 text-sm text-slate-600">Override account lockout for a user by ID.</p>
        <form
          className="mt-4 flex flex-wrap gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            setUnlockMessage(null);
            unlockMutation.mutate();
          }}
        >
          <input
            value={unlockUserId}
            onChange={(e) => setUnlockUserId(e.target.value)}
            placeholder="User UUID"
            className="min-w-[280px] flex-1 rounded-lg border px-3 py-2 text-sm"
            required
          />
          <button
            type="submit"
            disabled={unlockMutation.isPending}
            className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            Unlock
          </button>
        </form>
        {unlockMessage && <p className="mt-2 text-sm text-slate-700">{unlockMessage}</p>}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-semibold text-slate-900">Audit log</h2>
            <p className="text-sm text-slate-600">Cross-tenant system events</p>
          </div>
          <div>
            <label htmlFor="orgFilter" className="sr-only">
              Filter by organization
            </label>
            <input
              id="orgFilter"
              value={orgFilter}
              onChange={(e) => setOrgFilter(e.target.value)}
              placeholder="Filter by org ID"
              className="rounded-lg border px-3 py-2 text-sm"
            />
          </div>
        </div>

        {entries.length === 0 ? (
          <EmptyState title="No audit entries" description="No events match the current filter." />
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-3 py-2">Time</th>
                  <th className="px-3 py-2">Action</th>
                  <th className="px-3 py-2">Entity</th>
                  <th className="px-3 py-2">Org</th>
                  <th className="px-3 py-2">User</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <tr key={entry.id} className="border-b border-slate-100">
                    <td className="whitespace-nowrap px-3 py-2 text-slate-600">
                      {new Date(entry.createdAt).toLocaleString()}
                    </td>
                    <td className="px-3 py-2">{entry.action}</td>
                    <td className="px-3 py-2 text-slate-600">
                      {entry.entity}
                      {entry.entityId ? ` (${entry.entityId.slice(0, 8)}…)` : ''}
                    </td>
                    <td className="px-3 py-2 font-mono text-xs">{entry.orgId?.slice(0, 8) ?? '—'}…</td>
                    <td className="px-3 py-2 font-mono text-xs">{entry.userId?.slice(0, 8) ?? '—'}…</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
