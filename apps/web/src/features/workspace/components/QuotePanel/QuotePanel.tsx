import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { QuoteStatus } from '@fmos/shared-constants';
import { useAuthStore } from '@/features/auth/stores/auth-store';
import {
  createPortalLink,
  createQuote,
  getActiveQuote,
  getQuoteHistory,
  transitionQuote,
} from '@/features/commercial/services/quote-api';

interface QuotePanelProps {
  projectId: string;
  editLocked: boolean;
}

const TRANSITIONS: Partial<Record<QuoteStatus, QuoteStatus[]>> = {
  draft: ['pending_review'],
  pending_review: ['approved', 'draft'],
  approved: ['sent_to_factory'],
};

export function QuotePanel({ projectId, editLocked }: QuotePanelProps) {
  const token = useAuthStore((s) => s.accessToken);
  const queryClient = useQueryClient();

  const { data, isLoading, error } = useQuery({
    queryKey: ['active-quote', projectId],
    queryFn: () => getActiveQuote(token!, projectId),
    enabled: !!token && !!projectId,
  });

  const quote = data?.quote;

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['active-quote', projectId] });
    queryClient.invalidateQueries({ queryKey: ['project', projectId] });
  };

  const createMutation = useMutation({
    mutationFn: () => createQuote(token!, projectId),
    onSuccess: invalidate,
  });

  const transitionMutation = useMutation({
    mutationFn: (targetStatus: QuoteStatus) =>
      transitionQuote(token!, quote!.id, { targetStatus }),
    onSuccess: invalidate,
  });

  const portalMutation = useMutation({
    mutationFn: (email: string) => createPortalLink(token!, quote!.id, { clientEmail: email }),
  });

  const historyQuery = useQuery({
    queryKey: ['quote-history', quote?.id],
    queryFn: () => getQuoteHistory(token!, quote!.id),
    enabled: !!token && !!quote?.id,
  });

  if (isLoading) {
    return <div className="p-3 text-xs text-slate-500">Loading quote…</div>;
  }

  if (error) {
    return <div className="p-3 text-xs text-red-600">Failed to load quote.</div>;
  }

  if (!quote) {
    return (
      <div className="space-y-2 p-3">
        <p className="text-xs text-slate-500">No quote generated yet.</p>
        <button
          type="button"
          disabled={createMutation.isPending || editLocked}
          onClick={() => createMutation.mutate()}
          className="w-full rounded bg-brand-600 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50"
        >
          {createMutation.isPending ? 'Generating…' : 'Generate quote from BOM'}
        </button>
      </div>
    );
  }

  const nextStatuses = TRANSITIONS[quote.status] ?? [];

  return (
    <div className="space-y-3 p-3 text-xs">
      <div className="rounded border border-slate-200 bg-slate-50 p-2">
        <p className="font-medium capitalize text-slate-900">Status: {quote.status.replace(/_/g, ' ')}</p>
        <p className="text-slate-600">Taxable: ₹{quote.taxableValue?.toFixed(2) ?? '—'}</p>
        <p className="text-slate-600">
          GST: ₹{quote.cgst?.toFixed(2) ?? '—'} + ₹{quote.sgst?.toFixed(2) ?? '—'}
        </p>
        <p className="text-slate-500">Version {quote.version}</p>
      </div>

      {editLocked && (
        <div className="rounded bg-amber-50 px-2 py-1 text-amber-800">
          Project locked (BR-011) — geometry edits blocked.
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {nextStatuses.map((status) => (
          <button
            key={status}
            type="button"
            disabled={transitionMutation.isPending}
            onClick={() => transitionMutation.mutate(status)}
            className="rounded border border-slate-300 px-2 py-1 capitalize hover:bg-slate-50"
          >
            → {status.replace(/_/g, ' ')}
          </button>
        ))}
      </div>

      {quote.status === 'pending_review' && (
        <button
          type="button"
          disabled={portalMutation.isPending}
          onClick={() => {
            const email = window.prompt('Client email for portal link:');
            if (email) portalMutation.mutate(email);
          }}
          className="w-full rounded border border-brand-300 px-2 py-1 text-brand-700"
        >
          Create portal link
        </button>
      )}

      {portalMutation.data && (
        <div className="rounded bg-green-50 p-2 text-green-800 break-all">
          Portal: {portalMutation.data.portalUrl}
        </div>
      )}

      {historyQuery.data && historyQuery.data.revisions.length > 0 && (
        <div>
          <p className="mb-1 font-medium text-slate-700">Revision history</p>
          <ul className="max-h-32 space-y-1 overflow-y-auto text-slate-600">
            {historyQuery.data.revisions.map((rev) => (
              <li key={rev.id}>
                {rev.fromStatus ?? '—'} → {rev.toStatus ?? rev.action} ·{' '}
                {new Date(rev.createdAt).toLocaleString()}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
