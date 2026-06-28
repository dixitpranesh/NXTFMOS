import { BusinessRuleError } from './errors.js';
import { env } from '../config/env.js';

const LOOPBACK_HOSTNAMES = new Set([
  'localhost',
  '127.0.0.1',
  '0.0.0.0',
  '::1',
  '[::1]',
]);

const BLOCKED_METADATA_HOSTS = new Set(['metadata.google.internal']);

function isPrivateIpv4(host: string): boolean {
  const parts = host.split('.').map(Number);
  if (parts.length !== 4 || parts.some((p) => Number.isNaN(p))) {
    return false;
  }
  const [a, b] = parts;
  if (a === 10) return true;
  if (a === 127) return true;
  if (a === 0) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  return false;
}

/** OWASP A10 — block SSRF to internal/private targets (REQ-API / Phase 6 security). */
export function assertSafeWebhookUrl(
  rawUrl: string,
  options?: { allowLocalhost?: boolean },
): void {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new BusinessRuleError('Webhook URL is invalid');
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new BusinessRuleError('Webhook URL must use HTTP or HTTPS');
  }

  const hostname = parsed.hostname.toLowerCase();
  const allowLoopback = options?.allowLocalhost ?? (env.isDevelopment || env.isTest);

  if (BLOCKED_METADATA_HOSTS.has(hostname)) {
    throw new BusinessRuleError('Webhook URL must not target metadata endpoints');
  }

  if (hostname.endsWith('.local') || hostname.endsWith('.internal')) {
    throw new BusinessRuleError('Webhook URL must not target internal hostnames');
  }

  if (isPrivateIpv4(hostname)) {
    if (!(allowLoopback && LOOPBACK_HOSTNAMES.has(hostname))) {
      throw new BusinessRuleError('Webhook URL must not target private IP addresses');
    }
  }

  if (!allowLoopback && LOOPBACK_HOSTNAMES.has(hostname)) {
    throw new BusinessRuleError('Webhook URL must not target localhost or loopback addresses');
  }
}
