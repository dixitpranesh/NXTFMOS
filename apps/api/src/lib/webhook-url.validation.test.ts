import { describe, it, expect } from 'vitest';
import { assertSafeWebhookUrl } from './webhook-url.validation.js';

describe('Webhook URL validation (OWASP A10)', () => {
  it('allows public HTTPS URLs', () => {
    expect(() => assertSafeWebhookUrl('https://hooks.example.com/fmos')).not.toThrow();
  });

  it('blocks private IP addresses when localhost is disallowed', () => {
    expect(() =>
      assertSafeWebhookUrl('http://192.168.1.50/hook', { allowLocalhost: false }),
    ).toThrow('private IP');
  });

  it('blocks internal hostnames', () => {
    expect(() => assertSafeWebhookUrl('https://svc.cluster.local/hook')).toThrow(
      'internal hostnames',
    );
  });

  it('blocks non-HTTP(S) schemes', () => {
    expect(() => assertSafeWebhookUrl('ftp://example.com/hook')).toThrow('HTTP or HTTPS');
  });
});
