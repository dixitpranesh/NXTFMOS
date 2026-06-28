import type { PrismaClient } from '@prisma/client';
import type { ApiRuleRegistry } from '@fmos/shared-types';
import type { CreateRuleInput, UpdateRuleInput } from '@fmos/shared-validation';
import { manufacturingRuleJsonSchema } from '@fmos/shared-validation';
import { NotFoundError } from '../../lib/errors.js';
import { cacheKeys, getCacheService } from '../../lib/cache.service.js';

export class RuleRepository {
  constructor(private readonly prisma: PrismaClient) {}

  listGlobalCatalog() {
    return this.prisma.globalRuleCatalog.findMany({ orderBy: { furnitureType: 'asc' } });
  }

  list(orgId: string, furnitureType?: string, cursor?: string, limit = 50) {
    return this.prisma.ruleRegistry.findMany({
      where: {
        OR: [{ orgId }, { orgId: null }],
        ...(furnitureType ? { furnitureType } : {}),
        ...(cursor ? { id: { gt: cursor } } : {}),
      },
      orderBy: { id: 'asc' },
      take: limit + 1,
    });
  }

  findById(orgId: string, id: string) {
    return this.prisma.ruleRegistry.findFirst({
      where: {
        id,
        OR: [{ orgId }, { orgId: null }],
      },
    });
  }

  create(orgId: string, input: CreateRuleInput) {
    const validated = manufacturingRuleJsonSchema.parse(input.manufacturingRuleJson);
    return this.prisma.ruleRegistry.create({
      data: {
        orgId,
        furnitureType: input.furnitureType,
        manufacturingRuleJson: validated,
        schemaVersion: input.schemaVersion,
      },
    });
  }

  update(orgId: string, id: string, input: UpdateRuleInput) {
    const validated = manufacturingRuleJsonSchema.parse(input.manufacturingRuleJson);
    return this.prisma.ruleRegistry.updateMany({
      where: { id, orgId },
      data: {
        manufacturingRuleJson: validated,
        schemaVersion: input.schemaVersion ?? 'structural_rule_v1',
      },
    });
  }

  toApi(rule: {
    id: string;
    orgId: string | null;
    furnitureType: string;
    manufacturingRuleJson: unknown;
    schemaVersion: string;
    createdAt: Date;
    updatedAt: Date;
  }): ApiRuleRegistry {
    return {
      id: rule.id,
      orgId: rule.orgId,
      furnitureType: rule.furnitureType as ApiRuleRegistry['furnitureType'],
      manufacturingRuleJson: rule.manufacturingRuleJson as Record<string, unknown>,
      schemaVersion: rule.schemaVersion,
      createdAt: rule.createdAt.toISOString(),
      updatedAt: rule.updatedAt.toISOString(),
    };
  }
}

export class RuleService {
  private readonly repo: RuleRepository;

  constructor(prisma: PrismaClient) {
    this.repo = new RuleRepository(prisma);
  }

  async list(orgId: string, furnitureType?: string, cursor?: string, limit = 50) {
    const orgRules = await this.repo.list(orgId, furnitureType, cursor, limit);
    const globals = await this.repo.listGlobalCatalog();

    const orgTypes = new Set(orgRules.map((r) => r.furnitureType));
    const merged = [
      ...orgRules.map((r) => this.repo.toApi(r)),
      ...globals
        .filter((g) => !orgTypes.has(g.furnitureType))
        .filter((g) => !furnitureType || g.furnitureType === furnitureType)
        .map((g) => ({
          id: g.id,
          orgId: null,
          furnitureType: g.furnitureType as ApiRuleRegistry['furnitureType'],
          manufacturingRuleJson: g.manufacturingRuleJson as Record<string, unknown>,
          schemaVersion: g.schemaVersion,
          createdAt: g.createdAt.toISOString(),
          updatedAt: g.updatedAt.toISOString(),
        })),
    ];

    return {
      items: merged,
      nextCursor: orgRules.length > limit ? orgRules[limit - 1]!.id : null,
    };
  }

  async create(orgId: string, input: CreateRuleInput) {
    const rule = await this.repo.create(orgId, input);
    await getCacheService().del(cacheKeys.rule(orgId, input.furnitureType));
    return { rule: this.repo.toApi(rule) };
  }

  async update(orgId: string, id: string, input: UpdateRuleInput) {
    const existing = await this.repo.findById(orgId, id);
    if (!existing || existing.orgId !== orgId) {
      throw new NotFoundError('Rule not found or not editable');
    }
    await this.repo.update(orgId, id, input);
    await getCacheService().del(cacheKeys.rule(orgId, existing.furnitureType));
    const updated = await this.repo.findById(orgId, id);
    return { rule: this.repo.toApi(updated!) };
  }
}
