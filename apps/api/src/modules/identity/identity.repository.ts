import type { Prisma, PrismaClient } from '@prisma/client';
import type { PermissionCode } from '@fmos/shared-constants';

export class UserRepository {
  constructor(private readonly prisma: PrismaClient) {}

  findByEmail(email: string) {
    return this.prisma.user.findFirst({
      where: { email, deletedAt: null },
    });
  }

  findById(id: string) {
    return this.prisma.user.findFirst({
      where: { id, deletedAt: null },
    });
  }

  create(data: { email: string; passwordHash: string }) {
    return this.prisma.user.create({ data });
  }
}

export class RefreshTokenRepository {
  constructor(private readonly prisma: PrismaClient) {}

  create(data: { userId: string; tokenHash: string; expiresAt: Date }) {
    return this.prisma.refreshToken.create({ data });
  }

  findByHash(tokenHash: string) {
    return this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });
  }

  revoke(id: string) {
    return this.prisma.refreshToken.update({
      where: { id },
      data: { revokedAt: new Date() },
    });
  }

  revokeAllForUser(userId: string) {
    return this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
}

export class RoleRepository {
  constructor(private readonly prisma: PrismaClient) {}

  findSystemRoleByName(name: string) {
    return this.prisma.role.findFirst({
      where: { name, orgId: null },
      include: { permissions: true },
    });
  }

  findById(id: string) {
    return this.prisma.role.findUnique({
      where: { id },
      include: { permissions: true },
    });
  }

  getPermissionsForRole(roleId: string): Promise<PermissionCode[]> {
    return this.prisma.rolePermission
      .findMany({ where: { roleId } })
      .then((rows) => rows.map((row) => row.permissionCode as PermissionCode));
  }
}

export class AuditRepository {
  constructor(private readonly prisma: PrismaClient) {}

  log(data: {
    orgId?: string;
    userId?: string;
    action: string;
    entity: string;
    entityId?: string;
    payload?: Prisma.InputJsonValue;
  }) {
    return this.prisma.auditLedger.create({ data });
  }
}
