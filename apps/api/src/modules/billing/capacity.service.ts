import type { PrismaClient } from '@prisma/client';
import type { PlanLimits } from '@fmos/shared-constants';
import type { CapacityResource } from '@fmos/shared-constants';
import { BusinessRuleError } from '../../lib/errors.js';
import { SubscriptionRepository } from '../tenancy/tenancy.repository.js';

export class CapacityService {
  private readonly subscriptionRepo: SubscriptionRepository;

  constructor(prisma: PrismaClient) {
    this.subscriptionRepo = new SubscriptionRepository(prisma);
  }

  async getPlanLimits(orgId: string): Promise<PlanLimits> {
    const subscription = await this.subscriptionRepo.findByOrgId(orgId);
    if (!subscription?.plan?.limits) {
      throw new BusinessRuleError('Organization subscription not found');
    }
    return subscription.plan.limits as unknown as PlanLimits;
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
