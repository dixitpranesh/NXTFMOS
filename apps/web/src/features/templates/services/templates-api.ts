import type { ApiTemplate } from '@fmos/shared-types';
import type { ApplyTemplateInput, CreateTemplateInput } from '@fmos/shared-validation';
import { apiRequest } from '@/shared/lib/api-client';

export function listTemplates(token: string) {
  return apiRequest<{ items: ApiTemplate[] }>('/v1/templates', { token });
}

export function getTemplate(token: string, id: string) {
  return apiRequest<{ template: ApiTemplate }>(`/v1/templates/${id}`, { token });
}

export function createTemplate(token: string, input: CreateTemplateInput) {
  return apiRequest<{ template: ApiTemplate }>('/v1/templates', {
    token,
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function deleteTemplate(token: string, id: string) {
  return apiRequest<void>(`/v1/templates/${id}`, { token, method: 'DELETE' });
}

export function applyTemplate(token: string, templateId: string, input: ApplyTemplateInput) {
  return apiRequest<{ nodes: unknown[] }>(`/v1/templates/${templateId}/apply`, {
    token,
    method: 'POST',
    body: JSON.stringify(input),
  });
}
