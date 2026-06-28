import type { PrismaClient } from '@prisma/client';
import type { ApiMaterial, ApiMaterialInventory } from '@fmos/shared-types';
import type { CreateMaterialInput, UpdateInventoryInput } from '@fmos/shared-validation';
import { NotFoundError } from '../../lib/errors.js';
import { cacheKeys, cacheTtl, getCacheService } from '../../lib/cache.service.js';

export class MaterialRepository {
  constructor(private readonly prisma: PrismaClient) {}

  listByOrg(orgId: string) {
    return this.prisma.material.findMany({
      where: { orgId },
      include: { global: true },
      orderBy: { name: 'asc' },
    });
  }

  findById(orgId: string, id: string) {
    return this.prisma.material.findFirst({
      where: { id, orgId },
      include: { global: true },
    });
  }

  create(orgId: string, input: CreateMaterialInput) {
    return this.prisma.material.create({
      data: {
        orgId,
        name: input.name,
        globalMaterialId: input.globalMaterialId,
        overrideRate: input.overrideRate,
        overrideMetadata: (input.overrideMetadata ?? {}) as object,
      },
      include: { global: true },
    });
  }

  listInventory(orgId: string) {
    return this.prisma.materialInventory.findMany({
      where: { orgId },
      include: { material: { include: { global: true } } },
    });
  }

  upsertInventory(orgId: string, materialId: string, input: UpdateInventoryInput) {
    return this.prisma.materialInventory.upsert({
      where: { orgId_materialId: { orgId, materialId } },
      create: {
        orgId,
        materialId,
        quantity: input.quantity,
        reorderLevel: input.reorderLevel ?? 10,
        sheetLength: input.sheetLength ?? 2440,
        sheetWidth: input.sheetWidth ?? 1220,
      },
      update: {
        quantity: input.quantity,
        ...(input.reorderLevel !== undefined ? { reorderLevel: input.reorderLevel } : {}),
        ...(input.sheetLength !== undefined ? { sheetLength: input.sheetLength } : {}),
        ...(input.sheetWidth !== undefined ? { sheetWidth: input.sheetWidth } : {}),
      },
      include: { material: { include: { global: true } } },
    });
  }

  toApi(material: {
    id: string;
    orgId: string;
    name: string;
    globalMaterialId: string | null;
    overrideRate: { toNumber(): number } | null;
    overrideMetadata: unknown;
    global?: {
      id: string;
      code: string;
      name: string;
      density: { toNumber(): number } | null;
      laminateThickness: { toNumber(): number } | null;
      baseRate: { toNumber(): number };
      metadata: unknown;
    } | null;
  }): ApiMaterial {
    const baseRate = material.global?.baseRate.toNumber() ?? 0;
    const effectiveRate = material.overrideRate?.toNumber() ?? baseRate;

    return {
      id: material.id,
      orgId: material.orgId,
      name: material.name,
      globalMaterialId: material.globalMaterialId,
      globalMaterial: material.global
        ? {
            id: material.global.id,
            code: material.global.code,
            name: material.global.name,
            density: material.global.density?.toNumber() ?? null,
            laminateThickness: material.global.laminateThickness?.toNumber() ?? null,
            baseRate: material.global.baseRate.toNumber(),
            metadata: (material.global.metadata as Record<string, unknown>) ?? {},
          }
        : null,
      overrideRate: material.overrideRate?.toNumber() ?? null,
      overrideMetadata: (material.overrideMetadata as Record<string, unknown>) ?? {},
      effectiveRate,
    };
  }

  toInventoryApi(row: {
    id: string;
    materialId: string;
    sheetLength: { toNumber(): number };
    sheetWidth: { toNumber(): number };
    quantity: number;
    reorderLevel: number;
    updatedAt: Date;
  }): ApiMaterialInventory {
    return {
      id: row.id,
      materialId: row.materialId,
      sheetLength: row.sheetLength.toNumber(),
      sheetWidth: row.sheetWidth.toNumber(),
      quantity: row.quantity,
      reorderLevel: row.reorderLevel,
      updatedAt: row.updatedAt.toISOString(),
    };
  }
}

export class MaterialService {
  private readonly repo: MaterialRepository;

  constructor(prisma: PrismaClient) {
    this.repo = new MaterialRepository(prisma);
  }

  async list(orgId: string) {
    const cache = getCacheService();
    const cacheKey = cacheKeys.materials(orgId);
    const cached = await cache.get<{ materials: ApiMaterial[] }>(cacheKey);
    if (cached) {
      return cached;
    }

    const materials = await this.repo.listByOrg(orgId);
    const result = { materials: materials.map((m) => this.repo.toApi(m)) };
    await cache.set(cacheKey, result, cacheTtl.materials);
    return result;
  }

  async create(orgId: string, input: CreateMaterialInput) {
    const material = await this.repo.create(orgId, input);
    await getCacheService().del(cacheKeys.materials(orgId));
    return { material: this.repo.toApi(material) };
  }

  async listInventory(orgId: string) {
    const rows = await this.repo.listInventory(orgId);
    return {
      inventory: rows.map((r) => ({
        ...this.repo.toInventoryApi(r),
        material: this.repo.toApi(r.material),
      })),
    };
  }

  async updateInventory(orgId: string, materialId: string, input: UpdateInventoryInput) {
    const material = await this.repo.findById(orgId, materialId);
    if (!material) {
      throw new NotFoundError('Material not found');
    }
    const row = await this.repo.upsertInventory(orgId, materialId, input);
    return {
      inventory: {
        ...this.repo.toInventoryApi(row),
        material: this.repo.toApi(row.material),
      },
    };
  }
}
