import { getRedisClient } from './redis.client.js';

const memoryStore = new Map<string, { value: string; expiresAt: number }>();

function pruneMemory(key: string): void {
  const entry = memoryStore.get(key);
  if (entry && entry.expiresAt <= Date.now()) {
    memoryStore.delete(key);
  }
}

export class CacheService {
  async get<T>(key: string): Promise<T | null> {
    const redis = getRedisClient();
    if (redis) {
      try {
        const raw = await redis.get(key);
        if (raw) {
          return JSON.parse(raw) as T;
        }
      } catch {
        /* fall through */
      }
    }

    pruneMemory(key);
    const mem = memoryStore.get(key);
    if (!mem || mem.expiresAt <= Date.now()) {
      return null;
    }
    return JSON.parse(mem.value) as T;
  }

  async set(key: string, value: unknown, ttlSeconds: number): Promise<void> {
    const payload = JSON.stringify(value);
    const redis = getRedisClient();
    if (redis) {
      try {
        await redis.setex(key, ttlSeconds, payload);
        return;
      } catch {
        /* fall through */
      }
    }

    memoryStore.set(key, { value: payload, expiresAt: Date.now() + ttlSeconds * 1000 });
  }

  async del(key: string): Promise<void> {
    memoryStore.delete(key);
    const redis = getRedisClient();
    if (redis) {
      try {
        await redis.del(key);
      } catch {
        /* ignore */
      }
    }
  }

  async delByPrefix(prefix: string): Promise<void> {
    for (const key of memoryStore.keys()) {
      if (key.startsWith(prefix)) {
        memoryStore.delete(key);
      }
    }

    const redis = getRedisClient();
    if (!redis) {
      return;
    }

    try {
      let cursor = '0';
      do {
        const [next, keys] = await redis.scan(cursor, 'MATCH', `${prefix}*`, 'COUNT', 50);
        cursor = next;
        if (keys.length > 0) {
          await redis.del(...keys);
        }
      } while (cursor !== '0');
    } catch {
      /* ignore */
    }
  }
}

let cacheSingleton: CacheService | null = null;

export function getCacheService(): CacheService {
  if (!cacheSingleton) {
    cacheSingleton = new CacheService();
  }
  return cacheSingleton;
}

export const cacheKeys = {
  spatialTree: (orgId: string, projectId: string) => `cache:spatial:tree:${orgId}:${projectId}`,
  planLimits: (orgId: string) => `cache:plan:limits:${orgId}`,
  materials: (orgId: string) => `cache:materials:${orgId}`,
  rule: (orgId: string, furnitureType: string) => `cache:rule:${orgId}:${furnitureType}`,
} as const;

export const cacheTtl = {
  spatialTree: 30,
  planLimits: 300,
  materials: 600,
  rule: 600,
} as const;
