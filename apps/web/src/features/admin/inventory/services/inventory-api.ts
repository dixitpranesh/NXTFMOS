import type { UpdateInventoryInput } from '@fmos/shared-validation';
import { apiRequest } from '@/shared/lib/api-client';

export function updateInventory(token: string, materialId: string, input: UpdateInventoryInput) {
  return apiRequest<{ inventory: Record<string, unknown> }>(`/v1/inventory/${materialId}`, {
    token,
    method: 'PUT',
    body: JSON.stringify(input),
  });
}
