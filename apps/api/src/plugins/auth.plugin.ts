import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import fp from 'fastify-plugin';
import type { JwtPayload } from '@fmos/shared-types';
import { UnauthorizedError } from '../lib/errors.js';

async function authPlugin(app: FastifyInstance) {
  app.decorateRequest('authUser', null);

  app.decorate(
    'authenticate',
    async (request: FastifyRequest, _reply: FastifyReply) => {
      try {
        const payload = await request.jwtVerify<JwtPayload>();
        request.authUser = payload;
      } catch {
        throw new UnauthorizedError('Invalid or expired access token');
      }
    },
  );
}

export default fp(authPlugin, { name: 'auth-plugin' });
