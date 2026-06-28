import { createHmac } from 'node:crypto';

export function signWebhookPayload(secret: string, payload: string): string {
  const digest = createHmac('sha256', secret).update(payload).digest('hex');
  return `sha256=${digest}`;
}

export function verifyWebhookSignature(
  secret: string,
  payload: string,
  signature: string | undefined,
): boolean {
  if (!signature) {
    return false;
  }
  const expected = signWebhookPayload(secret, payload);
  return expected === signature;
}
