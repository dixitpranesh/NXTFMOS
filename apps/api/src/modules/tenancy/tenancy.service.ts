import type { Prisma, PrismaClient } from '@prisma/client';
import type { InviteMemberInput } from '@fmos/shared-validation';
import type { ApiMember, ApiOrganization, InviteResponse, PaginatedResponse } from '@fmos/shared-types';
import {
  BusinessRuleError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../../lib/errors.js';
import { addDuration, generateSecureToken, hashToken } from '../../lib/crypto.js';
import { AuditRepository, RoleRepository } from '../identity/identity.repository.js';
import { InviteRepository, MemberRepository, OrganizationRepository } from './tenancy.repository.js';
import { CapacityService } from '../billing/capacity.service.js';
import { emitMemberInvited } from '../integrations/integration-events.js';

export class TenancyService {
  private readonly orgs: OrganizationRepository;
  private readonly members: MemberRepository;
  private readonly invites: InviteRepository;
  private readonly roles: RoleRepository;
  private readonly audit: AuditRepository;
  private readonly capacity: CapacityService;

  constructor(private readonly prisma: PrismaClient) {
    this.orgs = new OrganizationRepository(prisma);
    this.members = new MemberRepository(prisma);
    this.invites = new InviteRepository(prisma);
    this.roles = new RoleRepository(prisma);
    this.audit = new AuditRepository(prisma);
    this.capacity = new CapacityService(prisma);
  }

  async assertOrgAccess(orgId: string, userId: string, isSuperUser: boolean) {
    if (isSuperUser) {
      const org = await this.orgs.findById(orgId);
      if (!org) throw new NotFoundError('Organization not found');
      return org;
    }

    const membership = await this.members.findMembership(orgId, userId);
    if (!membership) {
      throw new ForbiddenError('Cross-tenant access denied');
    }

    return membership.org;
  }

  async getCurrentOrganization(orgId: string): Promise<ApiOrganization> {
    const org = await this.orgs.findById(orgId);
    if (!org) {
      throw new NotFoundError('Organization not found');
    }

    const memberCount = await this.orgs.countMembers(org.id);

    return {
      id: org.id,
      name: org.name,
      slug: org.slug,
      branding: (org.branding as Record<string, unknown>) ?? {},
      planTier: org.planTier,
      memberCount,
    };
  }

  async updateOrganization(
    orgId: string,
    data: { name?: string; branding?: Prisma.InputJsonValue },
  ): Promise<ApiOrganization> {
    const org = await this.orgs.update(orgId, data);
    const memberCount = await this.orgs.countMembers(org.id);

    return {
      id: org.id,
      name: org.name,
      slug: org.slug,
      branding: (org.branding as Record<string, unknown>) ?? {},
      planTier: org.planTier,
      memberCount,
    };
  }

  async listMembers(
    orgId: string,
    limit: number,
    cursor?: string,
  ): Promise<PaginatedResponse<ApiMember>> {
    const rows = await this.members.listMembers(orgId, limit, cursor);
    const hasMore = rows.length > limit;
    const items = hasMore ? rows.slice(0, limit) : rows;

    return {
      items: items.map((row) => ({
        id: row.id,
        userId: row.userId,
        email: row.user.email,
        roleId: row.roleId,
        roleName: row.role.name,
        createdAt: row.createdAt.toISOString(),
      })),
      nextCursor: hasMore ? items[items.length - 1].id : null,
    };
  }

  async inviteMember(
    orgId: string,
    invitedBy: string,
    input: InviteMemberInput,
  ): Promise<InviteResponse> {
    const role = await this.roles.findById(input.roleId);
    if (!role || role.orgId !== null) {
      throw new NotFoundError('Invalid role');
    }

    if (role.name === 'Owner') {
      throw new BusinessRuleError('Cannot invite users as Owner');
    }

    const existingMember = await this.prisma.user.findFirst({
      where: { email: input.email, deletedAt: null },
    });

    if (existingMember) {
      const membership = await this.members.findMembership(orgId, existingMember.id);
      if (membership) {
        throw new ConflictError('User is already a member of this organization');
      }
    }

    const pendingInvite = await this.invites.findPendingByEmail(orgId, input.email);
    if (pendingInvite) {
      throw new ConflictError('A pending invite already exists for this email');
    }

    const memberCount = await this.orgs.countMembers(orgId);
    await this.capacity.checkLimit(orgId, 'members', memberCount);

    const rawToken = generateSecureToken();
    const tokenHash = hashToken(rawToken);
    const expiresAt = addDuration(new Date(), '7d');

    const invite = await this.invites.create({
      orgId,
      email: input.email,
      roleId: input.roleId,
      tokenHash,
      invitedBy,
      expiresAt,
    });

    await this.audit.log({
      orgId,
      userId: invitedBy,
      action: 'member.invited',
      entity: 'invite_token',
      entityId: invite.id,
      payload: { email: input.email, roleId: input.roleId },
    });

    await emitMemberInvited(this.prisma, orgId, invite.id, input.email);

    return {
      inviteId: invite.id,
      expiresAt: invite.expiresAt.toISOString(),
    };
  }

  async removeMember(orgId: string, targetUserId: string, actorUserId: string) {
    const membership = await this.members.findMembership(orgId, targetUserId);
    if (!membership) {
      throw new NotFoundError('Member not found');
    }

    if (membership.role.name === 'Owner') {
      const ownerCount = await this.members.countOwners(orgId);
      if (ownerCount <= 1) {
        throw new BusinessRuleError('Cannot remove the last Owner from the organization');
      }
    }

    await this.members.deleteMember(orgId, targetUserId);

    await this.audit.log({
      orgId,
      userId: actorUserId,
      action: 'member.removed',
      entity: 'organization_member',
      entityId: targetUserId,
    });
  }

  async listSystemRoles() {
    const roles = await this.prisma.role.findMany({
      where: { orgId: null },
      orderBy: { name: 'asc' },
    });

    return roles.map((role) => ({ id: role.id, name: role.name }));
  }
}
