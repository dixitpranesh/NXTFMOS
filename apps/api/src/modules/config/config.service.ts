import type { PrismaClient } from '@prisma/client';
import {
  PLATFORM_CONFIG_KEYS,
  type PlatformConfigKey,
} from '@fmos/shared-constants';
import { NotFoundError } from '../../lib/errors.js';
import { getCacheService } from '../../lib/cache.service.js';

const CACHE_TTL_SECONDS = 3600;

export class ConfigService {
  constructor(private readonly prisma: PrismaClient) {}

  async listCatalog() {
    const entries = await this.prisma.platformConfigEntry.findMany({
      select: {
        configKey: true,
        category: true,
        version: true,
        schemaVersion: true,
        sourceFile: true,
        updatedAt: true,
      },
      orderBy: { configKey: 'asc' },
    });

    return {
      items: entries,
      availableKeys: [...PLATFORM_CONFIG_KEYS],
    };
  }

  async getByKey(configKey: string) {
    if (!PLATFORM_CONFIG_KEYS.includes(configKey as PlatformConfigKey)) {
      throw new NotFoundError(`Unknown configuration key: ${configKey}`);
    }

    const cacheKey = `platform_config:${configKey}`;
    const cache = getCacheService();
    const cached = await cache.get<unknown>(cacheKey);
    if (cached) {
      return { configKey, payload: cached, cached: true };
    }

    const entry = await this.prisma.platformConfigEntry.findUnique({
      where: { configKey },
    });

    if (!entry) {
      throw new NotFoundError(
        `Configuration not loaded. Run: npm run migrate:legacy-config`,
      );
    }

    await cache.set(cacheKey, entry.payload, CACHE_TTL_SECONDS);

    return {
      configKey: entry.configKey,
      category: entry.category,
      version: entry.version,
      schemaVersion: entry.schemaVersion,
      sourceFile: entry.sourceFile,
      updatedAt: entry.updatedAt.toISOString(),
      payload: entry.payload,
      cached: false,
    };
  }
}
