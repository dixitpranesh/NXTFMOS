import { useQuery } from '@tanstack/react-query';
import { FURNITURE_TYPES, RULE_SCHEMA_VERSION } from '@fmos/shared-constants';
import type { ApiRuleRegistry } from '@fmos/shared-types';
import { useAuthStore } from '@/features/auth/stores/auth-store';
import { listRules } from '@/features/engineering/services/engineering-api';
import { EmptyState } from '@/shared/components/EmptyState';

export function RuleManagerPage() {
  const token = useAuthStore((s) => s.accessToken);

  const { data, isLoading, error } = useQuery({
    queryKey: ['admin-rules'],
    queryFn: () => listRules(token!),
    enabled: !!token,
  });

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-500 border-t-transparent" />
      </div>
    );
  }

  if (error) {
    return <p className="text-red-600">Failed to load rules.</p>;
  }

  const rules = data?.items ?? [];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Manufacturing Rules</h1>
        <p className="text-sm text-slate-600">
          S-006g — parametric rule registry ({RULE_SCHEMA_VERSION})
        </p>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-4 py-3">
          <h2 className="font-semibold text-slate-900">Global catalog ({FURNITURE_TYPES.length} types)</h2>
        </div>
        {rules.length === 0 ? (
          <EmptyState
            title="No rules seeded"
            description="Run npm run db:seed to load the global rule catalog."
          />
        ) : (
          <ul className="divide-y divide-slate-100">
            {rules.map((rule: ApiRuleRegistry) => (
              <li key={rule.id} className="flex items-center justify-between px-4 py-3 text-sm">
                <div>
                  <p className="font-medium capitalize text-slate-900">
                    {rule.furnitureType.replace(/_/g, ' ')}
                  </p>
                  <p className="text-xs text-slate-500">
                    {rule.orgId ? 'Org override' : 'Global'} · v{rule.schemaVersion}
                  </p>
                </div>
                <span className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                  {(rule.manufacturingRuleJson as { panelSet?: string }).panelSet ?? 'standard'}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
