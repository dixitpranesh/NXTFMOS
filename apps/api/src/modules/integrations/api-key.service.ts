import type { PrismaClient } from '@prisma/client';
import type { PermissionCode } from '@fmos/shared-constants';
import type { ApiApiKey, ApiApiKeyCreated } from '@fmos/shared-types';
import { API_KEY_PREFIX } from '@fmos/shared-constants';
import { hashToken, generateSecureToken } from '../../lib/crypto.js';
import { NotFoundError } from '../../lib/errors.js';

export class ApiKeyRepository {
  constructor(private readonly prisma: PrismaClient) {}

  create(data: {
    id: string;
    orgId: string;
    name: string;
    keyPrefix: string;
    secretHash: string;
    scopes: PermissionCode[];
    createdBy: string;
  }) {
    return this.prisma.apiKey.create({
      data: {
        ...data,
        scopes: data.scopes as unknown as object,
      },
    });
  }

  list(orgId: string) {
    return this.prisma.apiKey.findMany({
      where: { orgId, revokedAt: null },
      orderBy: { createdAt: 'desc' },
    });
  }

  findById(orgId: string, id: string) {
    return this.prisma.apiKey.findFirst({ where: { id, orgId } });
  }

  findByPrefix(prefix: string) {
    return this.prisma.apiKey.findFirst({
      where: { keyPrefix: prefix, revokedAt: null },
    });
  }

  revoke(orgId: string, id: string) {
    return this.prisma.apiKey.updateMany({
      where: { id, orgId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  toApi(key: {
    id: string;
    orgId: string;
    name: string;
    keyPrefix: string;
    scopes: unknown;
    revokedAt: Date | null;
    createdAt: Date;
  }): ApiApiKey {
    return {
      id: key.id,
      orgId: key.orgId,
      name: key.name,
      keyPrefix: key.keyPrefix,
      scopes: key.scopes as PermissionCode[],
      revokedAt: key.revokedAt?.toISOString() ?? null,
      createdAt: key.createdAt.toISOString(),
    };
  }
}

export class ApiKeyService {
  private readonly repo: ApiKeyRepository;

  constructor(private readonly prisma: PrismaClient) {
    this.repo = new ApiKeyRepository(prisma);
  }

  async create(orgId: string, userId: string, name: string, scopes: PermissionCode[]) {
    const keyId = crypto.randomUUID();
    const secret = generateSecureToken(16);
    const fullSecret = `${API_KEY_PREFIX}_${keyId}_${secret}`;
    const keyPrefix = `${API_KEY_PREFIX}_${keyId.slice(0, 8)}`;

    const saved = await this.repo.create({
      id: keyId,
      orgId,
      name,
      keyPrefix,
      secretHash: hashToken(fullSecret),
      scopes,
      createdBy: userId,
    });

    const api = this.repo.toApi(saved);
    return { ...api, secret: fullSecret } satisfies ApiApiKeyCreated;
  }

  async list(orgId: string) {
    const keys = await this.repo.list(orgId);
    return { items: keys.map((k) => this.repo.toApi(k)) };
  }

  async revoke(orgId: string, id: string) {
    const result = await this.repo.revoke(orgId, id);
    if (result.count === 0) {
      throw new NotFoundError('API key not found');
    }
  }

  async authenticate(rawToken: string): Promise<{
    orgId: string;
    keyId: string;
    scopes: PermissionCode[];
  } | null> {
    if (!rawToken.startsWith(`${API_KEY_PREFIX}_`)) {
      return null;
    }

    const parts = rawToken.split('_');
    if (parts.length < 4) {
      return null;
    }

    const keyId = parts[2]!;
    const key = await this.prisma.apiKey.findFirst({
      where: {
        id: keyId,
        revokedAt: null,
      },
    });

    if (!key || hashToken(rawToken) !== key.secretHash) {
      return null;
    }

    return {
      orgId: key.orgId,
      keyId: key.id,
      scopes: key.scopes as PermissionCode[],
    };
  }
}
