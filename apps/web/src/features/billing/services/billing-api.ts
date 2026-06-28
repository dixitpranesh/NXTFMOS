import type { ApiBillingSubscription } from '@fmos/shared-types';
import type { BillingCheckoutInput } from '@fmos/shared-validation';
import { apiRequest } from '@/shared/lib/api-client';

export function getBillingSubscription(token: string) {
  return apiRequest<ApiBillingSubscription>('/v1/billing/subscription', { token });
}

export function startCheckout(token: string, input: BillingCheckoutInput) {
  return apiRequest<{ checkoutUrl: string; sessionId: string; provider: string }>(
    '/v1/billing/checkout',
    { token, method: 'POST', body: JSON.stringify(input) },
  );
}

export function completeCheckout(token: string, input: BillingCheckoutInput) {
  return apiRequest<ApiBillingSubscription>('/v1/billing/checkout/complete', {
    token,
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function listInvoices(token: string) {
  return apiRequest<{
    invoices: Array<{
      id: string;
      amountCents: number;
      currency: string;
      status: string;
      createdAt: string;
    }>;
  }>('/v1/billing/invoices', { token });
}
