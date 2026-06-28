import { describe, it, expect } from 'vitest';
import { signWebhookPayload, verifyWebhookSignature } from './webhook.signature.js';

describe('Webhook HMAC signature', () => {
  it('signs and verifies payload (AC Phase 5)', () => {
    const secret = 'test-webhook-secret-16';
    const payload = JSON.stringify({ event: 'quote.approved', quoteId: 'q1' });
    const signature = signWebhookPayload(secret, payload);
    expect(signature).toMatch(/^sha256=[a-f0-9]{64}$/);
    expect(verifyWebhookSignature(secret, payload, signature)).toBe(true);
    expect(verifyWebhookSignature(secret, payload, 'sha256=invalid')).toBe(false);
  });
});
