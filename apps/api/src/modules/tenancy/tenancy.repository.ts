import type { Prisma, PrismaClient } from '@prisma/client';

export class OrganizationRepository {
  constructor(private readonly prisma: PrismaClient) {}

  findById(id: string) {
    return this.prisma.organization.findFirst({
      where: { id, deletedAt: null },
    });
  }

  findBySlug(slug: string) {
    return this.prisma.organization.findFirst({
      where: { slug, deletedAt: null },
    });
  }

  create(data: {
    name: string;
    slug: string;
    planTier: string;
    branding?: Prisma.InputJsonValue;
  }) {
    return this.prisma.organization.create({
      data: {
        name: data.name,
        slug: data.slug,
        planTier: data.planTier,
        branding: data.branding ?? {},
      },
    });
  }

  update(id: string, data: { name?: string; branding?: Prisma.InputJsonValue }) {
    return this.prisma.organization.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.branding !== undefined ? { branding: data.branding } : {}),
      },
    });
  }

  countMembers(orgId: string) {
    return this.prisma.organizationMember.count({ where: { orgId } });
  }
}

export class MemberRepository {
  constructor(private readonly prisma: PrismaClient) {}

  findMembership(orgId: string, userId: string) {
    return this.prisma.organizationMember.findUnique({
      where: { orgId_userId: { orgId, userId } },
      include: {
        role: { include: { permissions: true } },
        user: true,
        org: true,
      },
    });
  }

  findUserMemberships(userId: string) {
    return this.prisma.organizationMember.findMany({
      where: { userId, org: { deletedAt: null } },
      include: {
        role: true,
        org: true,
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  create(data: { orgId: string; userId: string; roleId: string }) {
    return this.prisma.organizationMember.create({
      data,
      include: {
        role: { include: { permissions: true } },
        user: true,
        org: true,
      },
    });
  }

  listMembers(orgId: string, limit: number, cursor?: string) {
    return this.prisma.organizationMember.findMany({
      where: {
        orgId,
        ...(cursor ? { id: { gt: cursor } } : {}),
      },
      include: {
        user: true,
        role: true,
      },
      orderBy: { id: 'asc' },
      take: limit + 1,
    });
  }

  deleteMember(orgId: string, userId: string) {
    return this.prisma.organizationMember.delete({
      where: { orgId_userId: { orgId, userId } },
    });
  }

  countOwners(orgId: string) {
    return this.prisma.organizationMember.count({
      where: { orgId, role: { name: 'Owner' } },
    });
  }
}

export class InviteRepository {
  constructor(private readonly prisma: PrismaClient) {}

  create(data: {
    orgId: string;
    email: string;
    roleId: string;
    tokenHash: string;
    invitedBy: string;
    expiresAt: Date;
  }) {
    return this.prisma.inviteToken.create({ data });
  }

  findByHash(tokenHash: string) {
    return this.prisma.inviteToken.findUnique({
      where: { tokenHash },
      include: { org: true },
    });
  }

  markAccepted(id: string) {
    return this.prisma.inviteToken.update({
      where: { id },
      data: { acceptedAt: new Date() },
    });
  }

  findPendingByEmail(orgId: string, email: string) {
    return this.prisma.inviteToken.findFirst({
      where: {
        orgId,
        email,
        acceptedAt: null,
        expiresAt: { gt: new Date() },
      },
    });
  }
}

export class SubscriptionRepository {
  constructor(private readonly prisma: PrismaClient) {}

  findPlanByCode(code: string) {
    return this.prisma.subscriptionPlan.findUnique({ where: { code } });
  }

  createSubscription(data: {
    orgId: string;
    planId: string;
    currentPeriodStart: Date;
    currentPeriodEnd: Date;
  }) {
    return this.prisma.subscription.create({ data });
  }

  findByOrgId(orgId: string) {
    return this.prisma.subscription.findUnique({
      where: { orgId },
      include: { plan: true },
    });
  }
}
