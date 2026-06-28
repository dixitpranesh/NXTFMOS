import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { SUBSCRIPTION_PLAN_CODES } from '@fmos/shared-constants';
import { useAuthStore } from '@/features/auth/stores/auth-store';
import {
  completeCheckout,
  getBillingSubscription,
  listInvoices,
  startCheckout,
} from '@/features/billing/services/billing-api';

export function BillingPage() {
  const token = useAuthStore((s) => s.accessToken);
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const simulatedPlan = searchParams.get('plan') as (typeof SUBSCRIPTION_PLAN_CODES)[number] | null;

  const { data, isLoading, error } = useQuery({
    queryKey: ['billing-subscription'],
    queryFn: () => getBillingSubscription(token!),
    enabled: !!token,
  });

  const invoicesQuery = useQuery({
    queryKey: ['billing-invoices'],
    queryFn: () => listInvoices(token!),
    enabled: !!token,
  });

  const checkoutMutation = useMutation({
    mutationFn: (planCode: (typeof SUBSCRIPTION_PLAN_CODES)[number]) =>
      startCheckout(token!, { planCode }),
    onSuccess: async (result) => {
      if (result.provider === 'stub') {
        const plan = searchParams.get('plan') ?? 'starter';
        await completeCheckout(token!, {
          planCode: plan as (typeof SUBSCRIPTION_PLAN_CODES)[number],
        });
        queryClient.invalidateQueries({ queryKey: ['billing-subscription'] });
      } else {
        window.location.href = result.checkoutUrl;
      }
    },
  });

  const completeSimulated = useMutation({
    mutationFn: () =>
      completeCheckout(token!, { planCode: simulatedPlan ?? 'starter' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['billing-subscription'] }),
  });

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-500 border-t-transparent" />
      </div>
    );
  }

  if (error) {
    return <p className="text-red-600">Failed to load billing information.</p>;
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Billing & Subscription</h1>
        <p className="text-sm text-slate-600">Manage plan tier and capacity limits (F-009)</p>
      </div>

      {simulatedPlan && (
        <div className="rounded-lg border border-brand-200 bg-brand-50 p-4 text-sm">
          <p>Complete stub checkout for plan: {simulatedPlan}</p>
          <button
            type="button"
            onClick={() => completeSimulated.mutate()}
            className="mt-2 rounded bg-brand-600 px-3 py-1 text-white"
          >
            Confirm payment (localhost stub)
          </button>
        </div>
      )}

      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="font-semibold text-slate-900">Current plan</h2>
        <p className="text-lg capitalize">{data?.planName}</p>
        <p className="text-sm text-slate-600">Status: {data?.status}</p>
        <p className="text-xs text-slate-500">
          Renews: {data ? new Date(data.currentPeriodEnd).toLocaleDateString() : '—'}
        </p>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="mb-2 font-semibold text-slate-900">Usage vs limits</h2>
        <ul className="space-y-1 text-sm">
          <li>Projects: {data?.usage.projects} / {data?.limits.maxProjects === -1 ? '∞' : data?.limits.maxProjects}</li>
          <li>Members: {data?.usage.members} / {data?.limits.maxMembers === -1 ? '∞' : data?.limits.maxMembers}</li>
          <li>Modules: {data?.usage.modules} / {data?.limits.maxModules === -1 ? '∞' : data?.limits.maxModules}</li>
        </ul>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="mb-2 font-semibold text-slate-900">Upgrade plan</h2>
        <div className="flex flex-wrap gap-2">
          {SUBSCRIPTION_PLAN_CODES.filter((c) => c !== 'free').map((code) => (
            <button
              key={code}
              type="button"
              disabled={checkoutMutation.isPending}
              onClick={() => checkoutMutation.mutate(code)}
              className="rounded border border-slate-300 px-3 py-1.5 text-sm capitalize hover:bg-slate-50"
            >
              {code}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-slate-500">
          Localhost uses stub payment provider (GAP-07). Razorpay keys enable live checkout hook.
        </p>
      </div>

      {invoicesQuery.data && invoicesQuery.data.invoices.length > 0 && (
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <h2 className="mb-2 font-semibold text-slate-900">Invoices</h2>
          <ul className="text-sm">
            {invoicesQuery.data.invoices.map((inv) => (
              <li key={inv.id} className="flex justify-between border-b py-1">
                <span>{new Date(inv.createdAt).toLocaleDateString()}</span>
                <span>
                  ₹{(inv.amountCents / 100).toFixed(2)} · {inv.status}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
