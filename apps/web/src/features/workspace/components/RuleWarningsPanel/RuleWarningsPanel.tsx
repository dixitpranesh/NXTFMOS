import { useMutation } from '@tanstack/react-query';
import { useAuthStore } from '@/features/auth/stores/auth-store';
import type { RuleEvaluationResult, RuleWarning } from '@fmos/shared-types';
import { validateProject } from '@/features/engineering/services/engineering-api';

interface RuleWarningsPanelProps {
  projectId: string;
}

export function RuleWarningsPanel({ projectId }: RuleWarningsPanelProps) {
  const token = useAuthStore((s) => s.accessToken);

  const mutation = useMutation({
    mutationFn: () => validateProject(token!, projectId),
  });

  const result = mutation.data as RuleEvaluationResult | undefined;

  return (
    <div className="space-y-2 p-3">
      <button
        type="button"
        onClick={() => mutation.mutate()}
        disabled={mutation.isPending}
        className="w-full rounded bg-brand-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-700 disabled:opacity-50"
      >
        {mutation.isPending ? 'Validating…' : 'Run server validation'}
      </button>

      {mutation.error && (
        <p className="text-xs text-red-600">Validation request failed.</p>
      )}

      {result && (
        <div className="space-y-2">
          <p
            className={`text-xs font-medium ${result.passed ? 'text-green-700' : 'text-red-600'}`}
          >
            {result.passed ? 'Passed' : 'Failed'} · {result.panelCount} panels
          </p>
          {[...result.errors, ...result.warnings].map((item: RuleWarning, idx: number) => (
            <div
              key={`${item.ruleId}-${idx}`}
              className={`rounded px-2 py-1 text-xs ${
                item.severity === 'error' ? 'bg-red-50 text-red-800' : 'bg-amber-50 text-amber-800'
              }`}
            >
              {item.message}
            </div>
          ))}
          {result.errors.length === 0 && result.warnings.length === 0 && result.passed && (
            <p className="text-xs text-green-700">All rules passed.</p>
          )}
        </div>
      )}
    </div>
  );
}
