import type { ApiBom, ApiMaterial, ApiPanel, ApiRuleRegistry, RuleEvaluationResult } from '@fmos/shared-types';
import type { BomCompareInput, CreateMaterialInput, CreateRuleInput } from '@fmos/shared-validation';
import { apiRequest } from '@/shared/lib/api-client';

export function listMaterials(token: string) {
  return apiRequest<{ materials: ApiMaterial[] }>('/v1/materials', { token });
}

export function createMaterial(token: string, input: CreateMaterialInput) {
  return apiRequest<{ material: ApiMaterial }>('/v1/materials', {
    token,
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function listInventory(token: string) {
  return apiRequest<{ inventory: Array<{ material: ApiMaterial } & Record<string, unknown>> }>(
    '/v1/inventory',
    { token },
  );
}

export function listRules(token: string) {
  return apiRequest<{ items: ApiRuleRegistry[]; nextCursor: string | null }>('/v1/admin/rules', {
    token,
  });
}

export function createRule(token: string, input: CreateRuleInput) {
  return apiRequest<{ rule: ApiRuleRegistry }>('/v1/admin/rules', {
    token,
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function getModulePanels(token: string, moduleId: string) {
  return apiRequest<{ panels: ApiPanel[] }>(`/v1/modules/${moduleId}/panels`, { token });
}

export function validateProject(token: string, projectId: string) {
  return apiRequest<RuleEvaluationResult>(`/v1/projects/${projectId}/validate`, {
    token,
    method: 'POST',
  });
}

export function getProjectBom(token: string, projectId: string) {
  return apiRequest<ApiBom>(`/v1/projects/${projectId}/bom`, { token });
}

export function compareBomPreview(token: string, projectId: string, input: BomCompareInput) {
  return apiRequest<{ serverHash: string; hasDiscrepancy: boolean; logged: boolean }>(
    `/v1/projects/${projectId}/bom/compare`,
    { token, method: 'POST', body: JSON.stringify(input) },
  );
}

/** Client diagnostic BOM hash — mirrors server SHA-256 (REQ-BOM-002 / BR-054) */
export async function hashPreviewLineItems(
  items: Array<{ referenceId: string; lineCost: number }>,
): Promise<string> {
  const payload = items
    .map((i) => `${i.referenceId}:${i.lineCost.toFixed(2)}`)
    .sort()
    .join('|');
  const data = new TextEncoder().encode(payload);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
