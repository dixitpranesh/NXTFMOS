import { Redis } from 'ioredis';
import { env } from '../config/env.js';

let client: Redis | null = null;
let connectAttempted = false;

/** Shared Redis connection; null when unavailable (tests / no Redis). */
export function getRedisClient(): Redis | null {
  if (env.isTest) {
    return null;
  }
  if (client) {
    return client;
  }
  if (connectAttempted) {
    return null;
  }
  connectAttempted = true;

  try {
    client = new Redis(env.REDIS_URL, {
      maxRetriesPerRequest: 1,
      lazyConnect: true,
      enableOfflineQueue: false,
    });
    client.on('error', () => {
      /* swallow — cache falls back to direct DB */
    });
    void client.connect().catch(() => {
      client?.disconnect();
      client = null;
    });
    return client;
  } catch {
    return null;
  }
}

export async function closeRedisClient(): Promise<void> {
  if (client) {
    await client.quit();
    client = null;
  }
  connectAttempted = false;
}
