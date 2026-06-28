import type { JwtPayload } from '@fmos/shared-types';
import type { PermissionCode } from '@fmos/shared-constants';
import type { ExtendedPrismaClient } from '../lib/prisma.js';

declare module 'fastify' {
  interface FastifyRequest {
    authUser: JwtPayload | null;
  }

  interface FastifyInstance {
    prisma: ExtendedPrismaClient;
    authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
    authorize: (
      permission: PermissionCode,
    ) => (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }
}

declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: JwtPayload;
    user: JwtPayload;
  }
}

export {};
