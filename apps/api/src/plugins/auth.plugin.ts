import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import fp from 'fastify-plugin';
import type { JwtPayload } from '@fmos/shared-types';
import { API_KEY_PREFIX } from '@fmos/shared-constants';
import { UnauthorizedError } from '../lib/errors.js';
import { ApiKeyService } from '../modules/integrations/api-key.service.js';

async function authPlugin(app: FastifyInstance) {
  app.decorateRequest('authUser', null);

  app.decorate(
    'authenticate',
    async (request: FastifyRequest, _reply: FastifyReply) => {
      const authHeader = request.headers.authorization;

      if (authHeader?.startsWith(`Bearer ${API_KEY_PREFIX}_`)) {
        const rawToken = authHeader.slice('Bearer '.length);
        const apiKeyService = new ApiKeyService(app.prisma);
        const auth = await apiKeyService.authenticate(rawToken);
        if (!auth) {
          throw new UnauthorizedError('Invalid API key');
        }
        request.authUser = {
          sub: auth.keyId,
          orgId: auth.orgId,
          permissions: auth.scopes,
          isSuperUser: false,
        };
        return;
      }

      try {
        const payload = await request.jwtVerify<JwtPayload>();
        const user = await app.prisma.user.findUnique({ where: { id: payload.sub } });
        if (user?.lockedAt) {
          throw new UnauthorizedError('Account is locked');
        }
        request.authUser = payload;
      } catch (error) {
        if (error instanceof UnauthorizedError) {
          throw error;
        }
        throw new UnauthorizedError('Invalid or expired access token');
      }
    },
  );
}

export default fp(authPlugin, { name: 'auth-plugin' });
