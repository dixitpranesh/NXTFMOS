import type { PrismaClient } from '@prisma/client';
import type { ApiBillingSubscription } from '@fmos/shared-types';
import type { BillingCheckoutInput } from '@fmos/shared-validation';
import type { PlanLimits, SubscriptionPlanCode } from '@fmos/shared-constants';
import {
  DUNNING_ALERT_DAYS,
  DUNNING_CANCEL_DAYS,
  DUNNING_SUSPEND_DAYS,
} from '@fmos/shared-constants';
import { NotFoundError } from '../../lib/errors.js';
import { AuditRepository } from '../identity/identity.repository.js';
import { SubscriptionRepository } from '../tenancy/tenancy.repository.js';
import { CapacityService } from './capacity.service.js';
import { createPaymentProvider } from './payment.provider.js';

export class BillingService {
  private readonly subscriptions: SubscriptionRepository;
  private readonly capacity: CapacityService;
  private readonly audit: AuditRepository;
  private readonly payment = createPaymentProvider();

  constructor(private readonly prisma: PrismaClient) {
    this.subscriptions = new SubscriptionRepository(prisma);
    this.capacity = new CapacityService(prisma);
    this.audit = new AuditRepository(prisma);
  }

  async getSubscription(orgId: string): Promise<ApiBillingSubscription> {
    const subscription = await this.subscriptions.findByOrgId(orgId);
    if (!subscription?.plan) {
      throw new NotFoundError('Subscription not found');
    }

    const limits = subscription.plan.limits as unknown as PlanLimits;
    const usage = await this.getUsage(orgId);

    return {
      planCode: subscription.plan.code,
      planName: subscription.plan.name,
      status: subscription.status,
      limits: limits as unknown as Record<string, number>,
      usage,
      currentPeriodEnd: subscription.currentPeriodEnd.toISOString(),
    };
  }

  private async getUsage(orgId: string) {
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const [projects, members, modules] = await Promise.all([
      this.prisma.project.count({ where: { orgId, deletedAt: null } }),
      this.prisma.organizationMember.count({ where: { orgId } }),
      this.prisma.spatialNode.count({ where: { orgId, nodeType: 'module' } }),
    ]);

    return {
      projects,
      members,
      modules,
      optimizationsThisMonth: 0,
    };
  }

  async checkout(orgId: string, userId: string, input: BillingCheckoutInput) {
    const plan = await this.prisma.subscriptionPlan.findUnique({
      where: { code: input.planCode },
    });
    if (!plan || !plan.isActive) {
      throw new NotFoundError('Subscription plan not found');
    }

    const session = await this.payment.createCheckoutSession({
      orgId,
      planCode: input.planCode as SubscriptionPlanCode,
      amountCents: plan.priceCents,
      currency: plan.currency,
    });

    await this.audit.log({
      orgId,
      userId,
      action: 'billing.checkout_started',
      entity: 'subscription',
      payload: { planCode: input.planCode, sessionId: session.sessionId },
    });

    return session;
  }

  async completeStubCheckout(orgId: string, userId: string, planCode: SubscriptionPlanCode) {
    const plan = await this.prisma.subscriptionPlan.findUnique({ where: { code: planCode } });
    if (!plan) {
      throw new NotFoundError('Plan not found');
    }

    const periodEnd = new Date();
    periodEnd.setMonth(periodEnd.getMonth() + 1);

    await this.prisma.subscription.update({
      where: { orgId },
      data: {
        planId: plan.id,
        status: 'active',
        currentPeriodStart: new Date(),
        currentPeriodEnd: periodEnd,
        canceledAt: null,
      },
    });

    await this.prisma.organization.update({
      where: { id: orgId },
      data: { planTier: planCode },
    });

    await this.prisma.invoice.create({
      data: {
        orgId,
        subscriptionId: (await this.subscriptions.findByOrgId(orgId))!.id,
        amountCents: plan.priceCents,
        currency: plan.currency,
        status: 'paid',
        provider: 'stub',
        providerRef: `stub_${Date.now()}`,
        paidAt: new Date(),
      },
    });

    await this.audit.log({
      orgId,
      userId,
      action: 'billing.checkout_completed',
      entity: 'subscription',
      payload: { planCode },
    });

    await this.capacity.invalidatePlanLimits(orgId);

    return this.getSubscription(orgId);
  }

  async listInvoices(orgId: string) {
    const rows = await this.prisma.invoice.findMany({
      where: { orgId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return {
      invoices: rows.map((inv) => ({
        id: inv.id,
        amountCents: inv.amountCents,
        currency: inv.currency,
        status: inv.status,
        provider: inv.provider,
        createdAt: inv.createdAt.toISOString(),
        paidAt: inv.paidAt?.toISOString() ?? null,
      })),
    };
  }

  async scheduleDunning(orgId: string) {
    const subscription = await this.subscriptions.findByOrgId(orgId);
    if (!subscription) {
      throw new NotFoundError('Subscription not found');
    }

    const now = new Date();
    const stages = [
      { stage: 'alert', days: DUNNING_ALERT_DAYS },
      { stage: 'suspend', days: DUNNING_SUSPEND_DAYS },
      { stage: 'cancel', days: DUNNING_CANCEL_DAYS },
    ];

    for (const { stage, days } of stages) {
      const scheduledAt = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
      await this.prisma.dunningEvent.create({
        data: {
          orgId,
          subscriptionId: subscription.id,
          stage,
          scheduledAt,
        },
      });
    }

    return { scheduled: stages.length };
  }

  async processDueDunning(limit = 10) {
    const due = await this.prisma.dunningEvent.findMany({
      where: { processedAt: null, scheduledAt: { lte: new Date() } },
      take: limit,
      include: { subscription: true },
    });

    for (const event of due) {
      if (event.stage === 'suspend') {
        await this.prisma.subscription.update({
          where: { id: event.subscriptionId },
          data: { status: 'suspended' },
        });
      }
      if (event.stage === 'cancel') {
        await this.prisma.subscription.update({
          where: { id: event.subscriptionId },
          data: { status: 'canceled', canceledAt: new Date() },
        });
      }
      await this.prisma.dunningEvent.update({
        where: { id: event.id },
        data: { processedAt: new Date() },
      });
    }

    return { processed: due.length };
  }

  async verifyCapacity(orgId: string, resource: Parameters<CapacityService['checkLimit']>[1], count: number) {
    await this.capacity.checkLimit(orgId, resource, count);
  }
}
