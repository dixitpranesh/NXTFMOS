import type { PrismaClient } from '@prisma/client';
import type { ManufacturingRuleJson } from '@fmos/shared-validation';
import { DEFAULT_FURNITURE_TYPE } from '@fmos/shared-constants';
import { manufacturingRuleJsonSchema } from '@fmos/shared-validation';

export interface ResolvedMaterial {
  materialId: string;
  effectiveRate: number;
}

export class MaterialResolverService {
  constructor(private readonly prisma: PrismaClient) {}

  async resolveForModule(
    orgId: string,
    moduleMetadata: Record<string, unknown>,
    rules: ManufacturingRuleJson,
  ): Promise<ResolvedMaterial | null> {
    const overrideMaterialId = moduleMetadata.materialId as string | undefined;
    if (overrideMaterialId) {
      const tenant = await this.prisma.material.findFirst({
        where: { id: overrideMaterialId, orgId },
        include: { global: true },
      });
      if (tenant) {
        return {
          materialId: tenant.id,
          effectiveRate: this.effectiveRate(tenant.overrideRate, tenant.global?.baseRate),
        };
      }
    }

    const tenantByCode = await this.prisma.material.findFirst({
      where: {
        orgId,
        global: { code: rules.defaultMaterialCode },
      },
      include: { global: true },
    });
    if (tenantByCode) {
      return {
        materialId: tenantByCode.id,
        effectiveRate: this.effectiveRate(tenantByCode.overrideRate, tenantByCode.global?.baseRate),
      };
    }

    const global = await this.prisma.globalMaterial.findUnique({
      where: { code: rules.defaultMaterialCode },
    });
    if (!global) {
      return null;
    }

    let material = await this.prisma.material.findFirst({
      where: { orgId, globalMaterialId: global.id },
      include: { global: true },
    });

    if (!material) {
      material = await this.prisma.material.create({
        data: {
          orgId,
          globalMaterialId: global.id,
          name: global.name,
        },
        include: { global: true },
      });
    }

    return {
      materialId: material.id,
      effectiveRate: this.effectiveRate(material.overrideRate, material.global?.baseRate),
    };
  }

  async ensureOrgMaterials(orgId: string) {
    const globals = await this.prisma.globalMaterial.findMany();
    for (const global of globals) {
      const existing = await this.prisma.material.findFirst({
        where: { orgId, globalMaterialId: global.id },
      });
      if (!existing) {
        await this.prisma.material.create({
          data: { orgId, globalMaterialId: global.id, name: global.name },
        });
      }
    }
  }

  private effectiveRate(
    override: { toNumber(): number } | null | undefined,
    base: { toNumber(): number } | null | undefined,
  ): number {
    if (override != null) return override.toNumber();
    if (base != null) return base.toNumber();
    return 0;
  }
}

export class RuleLoaderService {
  constructor(private readonly prisma: PrismaClient) {}

  async loadRule(orgId: string, furnitureType: string): Promise<ManufacturingRuleJson | null> {
    const orgRule = await this.prisma.ruleRegistry.findFirst({
      where: { orgId, furnitureType },
      orderBy: { updatedAt: 'desc' },
    });
    if (orgRule) {
      return manufacturingRuleJsonSchema.parse(orgRule.manufacturingRuleJson);
    }

    const globalRule = await this.prisma.globalRuleCatalog.findUnique({
      where: { furnitureType },
    });
    if (!globalRule) {
      return null;
    }

    return manufacturingRuleJsonSchema.parse(globalRule.manufacturingRuleJson);
  }

  getFurnitureType(metadata: Record<string, unknown>): string {
    const ft = metadata.furnitureType;
    if (typeof ft === 'string' && ft.length > 0) {
      return ft;
    }
    return DEFAULT_FURNITURE_TYPE;
  }
}
