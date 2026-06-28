import type { PrismaClient } from '@prisma/client';
import type { PlanLimits } from '@fmos/shared-constants';
import type { CapacityResource } from '@fmos/shared-constants';
import { BusinessRuleError } from '../../lib/errors.js';
import { SubscriptionRepository } from '../tenancy/tenancy.repository.js';
import { cacheKeys, cacheTtl, getCacheService } from '../../lib/cache.service.js';

export class CapacityService {
  private readonly subscriptionRepo: SubscriptionRepository;

  constructor(prisma: PrismaClient) {
    this.subscriptionRepo = new SubscriptionRepository(prisma);
  }

  async getPlanLimits(orgId: string): Promise<PlanLimits> {
    const cache = getCacheService();
    const cacheKey = cacheKeys.planLimits(orgId);
    const cached = await cache.get<PlanLimits>(cacheKey);
    if (cached) {
      return cached;
    }

    const subscription = await this.subscriptionRepo.findByOrgId(orgId);
    if (!subscription?.plan?.limits) {
      throw new BusinessRuleError('Organization subscription not found');
    }
    const limits = subscription.plan.limits as unknown as PlanLimits;
    await cache.set(cacheKey, limits, cacheTtl.planLimits);
    return limits;
  }

  async invalidatePlanLimits(orgId: string): Promise<void> {
    await getCacheService().del(cacheKeys.planLimits(orgId));
  }

  async checkLimit(
    orgId: string,
    resource: CapacityResource,
    currentCount: number,
  ): Promise<void> {
    const limits = await this.getPlanLimits(orgId);
    const limitMap: Record<CapacityResource, keyof PlanLimits> = {
      projects: 'maxProjects',
      members: 'maxMembers',
      modules: 'maxModules',
      optimizations: 'maxOptimizationsPerMonth',
    };

    const limitKey = limitMap[resource];
    const max = limits[limitKey];

    if (max === -1) {
      return;
    }

    if (currentCount >= max) {
      throw new BusinessRuleError(
        `Plan limit reached for ${resource}. Upgrade your subscription to continue.`,
      );
    }
  }
}
