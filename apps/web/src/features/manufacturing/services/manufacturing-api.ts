import type {
  ApiOptimizationExport,
  ApiOptimizationLayout,
  ApiOptimizationRun,
} from '@fmos/shared-types';
import type { OptimizeProjectInput } from '@fmos/shared-validation';
import { apiRequest } from '@/shared/lib/api-client';

export function enqueueOptimization(
  token: string,
  projectId: string,
  input: Partial<OptimizeProjectInput> = {},
) {
  return apiRequest<{
    optimizationRunId: string;
    status: string;
    run: ApiOptimizationRun;
  }>(`/v1/projects/${projectId}/optimize`, {
    token,
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function getLatestOptimization(token: string, projectId: string) {
  return apiRequest<{ run: ApiOptimizationRun | null }>(
    `/v1/projects/${projectId}/optimization/latest`,
    { token },
  );
}

export function getOptimizationStatus(token: string, runId: string) {
  return apiRequest<{
    status: string;
    wastePct: number | null;
    errorMessage: string | null;
    run: ApiOptimizationRun;
  }>(`/v1/optimization/${runId}/status`, { token });
}

export function getOptimizationLayout(token: string, runId: string) {
  return apiRequest<ApiOptimizationLayout>(`/v1/optimization/${runId}/layout`, { token });
}

export function exportOptimization(
  token: string,
  runId: string,
  type: 'cutlist' | 'edgeband' | 'gcode' | 'all' = 'all',
) {
  return apiRequest<ApiOptimizationExport>(
    `/v1/optimization/${runId}/export?type=${encodeURIComponent(type)}`,
    { token },
  );
}
