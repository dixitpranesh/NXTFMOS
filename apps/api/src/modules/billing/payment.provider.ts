import type { SubscriptionPlanCode } from '@fmos/shared-constants';
import { env } from '../../config/env.js';
export interface CheckoutSession {
  checkoutUrl: string;
  sessionId: string;
  provider: 'stub' | 'razorpay';
}

export interface PaymentProvider {
  createCheckoutSession(input: {
    orgId: string;
    planCode: SubscriptionPlanCode;
    amountCents: number;
    currency: string;
  }): Promise<CheckoutSession>;
  verifyWebhookSignature(payload: string, signature: string | undefined): boolean;
}

/** Localhost MVP — simulates checkout without Razorpay keys (GAP-07) */
export class StubPaymentProvider implements PaymentProvider {
  async createCheckoutSession(input: {
    orgId: string;
    planCode: SubscriptionPlanCode;
    amountCents: number;
  }): Promise<CheckoutSession> {
    const sessionId = `stub_${input.orgId}_${Date.now()}`;
    return {
      checkoutUrl: `${env.WEB_URL}/settings/billing?session=${sessionId}&plan=${input.planCode}`,
      sessionId,
      provider: 'stub',
    };
  }

  verifyWebhookSignature(): boolean {
    return true;
  }
}

export function createPaymentProvider(): PaymentProvider {
  if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
    // Razorpay integration hook — full SDK wiring deferred until G-05 sign-off
    return new StubPaymentProvider();
  }
  return new StubPaymentProvider();
}
