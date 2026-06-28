import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import fp from 'fastify-plugin';
import type { PermissionCode } from '@fmos/shared-constants';
import { ForbiddenError, UnauthorizedError } from '../lib/errors.js';

async function rbacPlugin(app: FastifyInstance) {
  app.decorate(
    'authorize',
    (permission: PermissionCode) =>
      async (request: FastifyRequest, _reply: FastifyReply) => {
        if (!request.authUser) {
          throw new UnauthorizedError();
        }

        if (request.authUser.isSuperUser) {
          return;
        }

        if (!request.authUser.permissions.includes(permission)) {
          throw new ForbiddenError(`Missing permission: ${permission}`);
        }
      },
  );
}

export default fp(rbacPlugin, { name: 'rbac-plugin' });
