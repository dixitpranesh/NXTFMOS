import * as argon2 from 'argon2';
import type { FastifyInstance, FastifyReply } from 'fastify';
import type { PrismaClient } from '@prisma/client';
import type { RegisterInput, LoginInput, AcceptInviteInput } from '@fmos/shared-validation';
import type {
  ApiOrganization,
  ApiOrganizationSummary,
  ApiUser,
  AuthTokensResponse,
  JwtPayload,
} from '@fmos/shared-types';
import type { PermissionCode } from '@fmos/shared-constants';
import { REFRESH_TOKEN_COOKIE } from '@fmos/shared-constants';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from '../../lib/errors.js';
import { addDuration, generateSecureToken, hashToken, uniqueSlug, parseDurationToMs } from '../../lib/crypto.js';
import { env } from '../../config/env.js';
import {
  AuditRepository,
  RefreshTokenRepository,
  RoleRepository,
  UserRepository,
} from './identity.repository.js';
import {
  InviteRepository,
  MemberRepository,
  OrganizationRepository,
  SubscriptionRepository,
} from '../tenancy/tenancy.repository.js';

export class AuthService {
  private readonly users: UserRepository;
  private readonly refreshTokens: RefreshTokenRepository;
  private readonly roles: RoleRepository;
  private readonly orgs: OrganizationRepository;
  private readonly members: MemberRepository;
  private readonly subscriptions: SubscriptionRepository;
  private readonly invites: InviteRepository;
  private readonly audit: AuditRepository;

  constructor(
    private readonly prisma: PrismaClient,
    private readonly app: FastifyInstance,
  ) {
    this.users = new UserRepository(prisma);
    this.refreshTokens = new RefreshTokenRepository(prisma);
    this.roles = new RoleRepository(prisma);
    this.orgs = new OrganizationRepository(prisma);
    this.members = new MemberRepository(prisma);
    this.subscriptions = new SubscriptionRepository(prisma);
    this.invites = new InviteRepository(prisma);
    this.audit = new AuditRepository(prisma);
  }

  async hashPassword(password: string) {
    return argon2.hash(password, { type: argon2.argon2id });
  }

  async verifyPassword(hash: string, password: string) {
    return argon2.verify(hash, password);
  }

  private mapUser(user: { id: string; email: string; isSuperUser: boolean }): ApiUser {
    return {
      id: user.id,
      email: user.email,
      isSuperUser: user.isSuperUser,
    };
  }

  private mapOrganization(
    org: { id: string; name: string; slug: string; branding: unknown; planTier: string },
    memberCount?: number,
  ): ApiOrganization {
    return {
      id: org.id,
      name: org.name,
      slug: org.slug,
      branding: (org.branding as Record<string, unknown>) ?? {},
      planTier: org.planTier,
      memberCount,
    };
  }

  async buildTokenPayload(userId: string, orgId: string): Promise<JwtPayload> {
    const membership = await this.members.findMembership(orgId, userId);
    if (!membership) {
      throw new ForbiddenError('Organization membership not found');
    }

    const user = await this.users.findById(userId);
    if (!user) {
      throw new NotFoundError('User not found');
    }

    const permissions = membership.role.permissions.map(
      (p) => p.permissionCode as PermissionCode,
    );

    return {
      sub: userId,
      orgId,
      permissions,
      isSuperUser: user.isSuperUser,
    };
  }

  async signAccessToken(payload: JwtPayload) {
    return this.app.jwt.sign(payload, { expiresIn: env.JWT_ACCESS_TTL });
  }

  async issueRefreshToken(userId: string) {
    const rawToken = generateSecureToken();
    const tokenHash = hashToken(rawToken);
    const expiresAt = addDuration(new Date(), env.JWT_REFRESH_TTL);

    await this.refreshTokens.create({ userId, tokenHash, expiresAt });
    return rawToken;
  }

  setRefreshCookie(reply: FastifyReply, token: string) {
    reply.setCookie(REFRESH_TOKEN_COOKIE, token, {
      httpOnly: true,
      secure: env.isProduction,
      sameSite: 'strict',
      path: '/v1/auth',
      maxAge: Math.floor(parseDurationToMs(env.JWT_REFRESH_TTL) / 1000),
    });
  }

  clearRefreshCookie(reply: FastifyReply) {
    reply.clearCookie(REFRESH_TOKEN_COOKIE, { path: '/v1/auth' });
  }

  async register(input: RegisterInput, reply: FastifyReply): Promise<AuthTokensResponse> {
    const existing = await this.users.findByEmail(input.email);
    if (existing) {
      throw new ConflictError('Email already registered');
    }

    const ownerRole = await this.roles.findSystemRoleByName('Owner');
    if (!ownerRole) {
      throw new Error('Owner role not seeded. Run database seed.');
    }

    const freePlan = await this.subscriptions.findPlanByCode('free');
    if (!freePlan) {
      throw new Error('Free subscription plan not seeded. Run database seed.');
    }

    const passwordHash = await this.hashPassword(input.password);
    const slug = await uniqueSlug(input.orgName, async (candidate) => {
      const found = await this.orgs.findBySlug(candidate);
      return found !== null;
    });

    const result = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: { email: input.email, passwordHash },
      });

      const org = await tx.organization.create({
        data: {
          name: input.orgName,
          slug,
          planTier: 'free',
        },
      });

      await tx.organizationMember.create({
        data: { orgId: org.id, userId: user.id, roleId: ownerRole.id },
      });

      const now = new Date();
      const periodEnd = addDuration(now, '30d');

      await tx.subscription.create({
        data: {
          orgId: org.id,
          planId: freePlan.id,
          status: 'active',
          currentPeriodStart: now,
          currentPeriodEnd: periodEnd,
        },
      });

      await tx.auditLedger.create({
        data: {
          orgId: org.id,
          userId: user.id,
          action: 'user.registered',
          entity: 'user',
          entityId: user.id,
        },
      });

      return { user, org };
    });

    const payload = await this.buildTokenPayload(result.user.id, result.org.id);
    const accessToken = await this.signAccessToken(payload);
    const refreshToken = await this.issueRefreshToken(result.user.id);
    this.setRefreshCookie(reply, refreshToken);

    const memberCount = await this.orgs.countMembers(result.org.id);

    return {
      accessToken,
      user: this.mapUser(result.user),
      organization: this.mapOrganization(result.org, memberCount),
    };
  }

  async login(input: LoginInput, reply: FastifyReply): Promise<AuthTokensResponse> {
    const user = await this.users.findByEmail(input.email);
    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    if (user.lockedAt) {
      throw new UnauthorizedError('Account is locked');
    }

    const valid = await this.verifyPassword(user.passwordHash, input.password);
    if (!valid) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const memberships = await this.members.findUserMemberships(user.id);
    if (memberships.length === 0) {
      throw new UnauthorizedError('User has no organization memberships');
    }

    const primary = memberships[0];
    const payload = await this.buildTokenPayload(user.id, primary.orgId);
    const accessToken = await this.signAccessToken(payload);
    const refreshToken = await this.issueRefreshToken(user.id);
    this.setRefreshCookie(reply, refreshToken);

    await this.audit.log({
      orgId: primary.orgId,
      userId: user.id,
      action: 'user.login',
      entity: 'user',
      entityId: user.id,
    });

    const organizations: ApiOrganizationSummary[] = memberships.map((m) => ({
      id: m.org.id,
      name: m.org.name,
      slug: m.org.slug,
      roleName: m.role.name,
    }));

    return {
      accessToken,
      user: this.mapUser(user),
      organizations,
    };
  }

  async refresh(refreshToken: string, reply: FastifyReply) {
    const tokenHash = hashToken(refreshToken);
    const stored = await this.refreshTokens.findByHash(tokenHash);

    if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
      throw new UnauthorizedError('Invalid refresh token');
    }

    await this.refreshTokens.revoke(stored.id);

    const memberships = await this.members.findUserMemberships(stored.userId);
    if (memberships.length === 0) {
      throw new UnauthorizedError('User has no organization memberships');
    }

    const payload = await this.buildTokenPayload(stored.userId, memberships[0].orgId);
    const accessToken = await this.signAccessToken(payload);
    const newRefreshToken = await this.issueRefreshToken(stored.userId);
    this.setRefreshCookie(reply, newRefreshToken);

    return { accessToken };
  }

  async logout(userId: string, refreshToken: string | undefined, reply: FastifyReply) {
    if (refreshToken) {
      const tokenHash = hashToken(refreshToken);
      const stored = await this.refreshTokens.findByHash(tokenHash);
      if (stored && !stored.revokedAt) {
        await this.refreshTokens.revoke(stored.id);
      }
    } else {
      await this.refreshTokens.revokeAllForUser(userId);
    }

    this.clearRefreshCookie(reply);
    await this.audit.log({
      userId,
      action: 'user.logout',
      entity: 'user',
      entityId: userId,
    });
  }

  async acceptInvite(input: AcceptInviteInput, reply: FastifyReply): Promise<AuthTokensResponse> {
    const tokenHash = hashToken(input.token);
    const invite = await this.invites.findByHash(tokenHash);

    if (!invite || invite.acceptedAt || invite.expiresAt < new Date()) {
      throw new NotFoundError('Invite not found or expired');
    }

    let user = await this.users.findByEmail(invite.email);

    if (!user) {
      const passwordHash = await this.hashPassword(input.password);
      user = await this.users.create({ email: invite.email, passwordHash });
    }

    const existingMembership = await this.members.findMembership(invite.orgId, user.id);
    if (existingMembership) {
      throw new ConflictError('User is already a member of this organization');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.organizationMember.create({
        data: { orgId: invite.orgId, userId: user!.id, roleId: invite.roleId },
      });
      await tx.inviteToken.update({
        where: { id: invite.id },
        data: { acceptedAt: new Date() },
      });
      await tx.auditLedger.create({
        data: {
          orgId: invite.orgId,
          userId: user!.id,
          action: 'member.invite_accepted',
          entity: 'organization_member',
          entityId: user!.id,
        },
      });
    });

    const payload = await this.buildTokenPayload(user.id, invite.orgId);
    const accessToken = await this.signAccessToken(payload);
    const refreshToken = await this.issueRefreshToken(user.id);
    this.setRefreshCookie(reply, refreshToken);

    const org = await this.orgs.findById(invite.orgId);
    const memberCount = org ? await this.orgs.countMembers(org.id) : undefined;

    return {
      accessToken,
      user: this.mapUser(user),
      organization: org ? this.mapOrganization(org, memberCount) : undefined,
    };
  }
}
