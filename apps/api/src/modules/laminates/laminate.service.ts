import type { PrismaClient } from '@prisma/client';
import type { LaminateListQuery } from '@fmos/shared-validation';
import type { ApiLaminate, LaminateListResponse } from '@fmos/shared-types';
import { mapLaminateToApi } from './laminate.mapper.js';

interface CacheEntry<T> {
  expiresAt: number;
  value: T;
}

const CACHE_TTL_MS = 5 * 60 * 1000;

export class LaminateService {
  private filterCache: CacheEntry<LaminateListResponse['filters']> | null = null;
  private listCache = new Map<string, CacheEntry<LaminateListResponse>>();

  constructor(
    private readonly prisma: PrismaClient,
    private readonly imageUrlPrefix: string,
  ) {}

  private getFromCache<T>(entry: CacheEntry<T> | null | undefined): T | null {
    if (!entry || entry.expiresAt < Date.now()) return null;
    return entry.value;
  }

  private setCache<T>(value: T): CacheEntry<T> {
    return { value, expiresAt: Date.now() + CACHE_TTL_MS };
  }

  async getFilters(): Promise<LaminateListResponse['filters']> {
    const cached = this.getFromCache(this.filterCache);
    if (cached) return cached;

    const [brands, finishTypes, catalogs] = await Promise.all([
      this.prisma.laminateCatalog.findMany({
        distinct: ['brand'],
        select: { brand: true },
        orderBy: { brand: 'asc' },
      }),
      this.prisma.laminateCatalog.findMany({
        where: { finishType: { not: null } },
        distinct: ['finishType'],
        select: { finishType: true },
        orderBy: { finishType: 'asc' },
      }),
      this.prisma.laminateCatalog.findMany({
        distinct: ['catalog'],
        select: { catalog: true },
        orderBy: { catalog: 'asc' },
      }),
    ]);

    const filters = {
      brands: brands.map((b) => b.brand),
      finishTypes: finishTypes.map((f) => f.finishType!).filter(Boolean),
      catalogs: catalogs.map((c) => c.catalog),
    };
    this.filterCache = this.setCache(filters);
    return filters;
  }

  async list(query: LaminateListQuery): Promise<LaminateListResponse> {
    const cacheKey = JSON.stringify(query);
    const cached = this.getFromCache(this.listCache.get(cacheKey));
    if (cached) return cached;

    const where = {
      ...(query.brand ? { brand: query.brand } : {}),
      ...(query.catalog ? { catalog: query.catalog } : {}),
      ...(query.category ? { catalog: query.category } : {}),
      ...(query.finish ? { finishType: query.finish.toUpperCase() } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search } },
              { code: { contains: query.search } },
              { id: { contains: query.search } },
            ],
          }
        : {}),
    };

    const skip = (query.page - 1) * query.pageSize;
    const [total, rows] = await Promise.all([
      this.prisma.laminateCatalog.count({ where }),
      this.prisma.laminateCatalog.findMany({
        where,
        orderBy: [{ brand: 'asc' }, { name: 'asc' }],
        skip,
        take: query.pageSize,
      }),
    ]);

    const filters = await this.getFilters();
    const result: LaminateListResponse = {
      items: rows.map((r) => mapLaminateToApi(r, this.imageUrlPrefix)),
      total,
      page: query.page,
      pageSize: query.pageSize,
      hasMore: skip + rows.length < total,
      filters,
    };

    this.listCache.set(cacheKey, this.setCache(result));
    return result;
  }

  async getById(id: string): Promise<ApiLaminate | null> {
    const row = await this.prisma.laminateCatalog.findUnique({ where: { id } });
    if (!row) return null;
    return mapLaminateToApi(row, this.imageUrlPrefix);
  }

  async getBrands(): Promise<string[]> {
    const filters = await this.getFilters();
    return filters.brands;
  }

  clearCache(): void {
    this.filterCache = null;
    this.listCache.clear();
  }
}
