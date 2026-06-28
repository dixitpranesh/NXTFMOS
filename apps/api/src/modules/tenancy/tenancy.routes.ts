import type { FastifyInstance } from 'fastify';
import type { Prisma } from '@prisma/client';
import {
  inviteMemberSchema,
  paginationQuerySchema,
  updateOrganizationSchema,
} from '@fmos/shared-validation';
import { TenancyService } from './tenancy.service.js';
import { ForbiddenError } from '../../lib/errors.js';

export async function tenancyRoutes(app: FastifyInstance) {
  const tenancyService = new TenancyService(app.prisma);

  app.get('/current', {
    preHandler: [app.authenticate],
    handler: async (request, reply) => {
      const org = await tenancyService.getCurrentOrganization(request.authUser!.orgId);
      return reply.send(org);
    },
  });

  app.patch('/current', {
    preHandler: [app.authenticate, app.authorize('org.manage')],
    handler: async (request, reply) => {
      const body = updateOrganizationSchema.parse(request.body);
      const org = await tenancyService.updateOrganization(request.authUser!.orgId, {
        ...body,
        branding: body.branding as Prisma.InputJsonValue | undefined,
      });
      return reply.send(org);
    },
  });

  app.get('/current/members', {
    preHandler: [app.authenticate, app.authorize('org.manage')],
    handler: async (request, reply) => {
      const query = paginationQuerySchema.parse(request.query);
      const members = await tenancyService.listMembers(
        request.authUser!.orgId,
        query.limit,
        query.cursor,
      );
      return reply.send(members);
    },
  });

  app.post('/current/members/invite', {
    preHandler: [app.authenticate, app.authorize('org.invite')],
    handler: async (request, reply) => {
      const body = inviteMemberSchema.parse(request.body);
      const invite = await tenancyService.inviteMember(
        request.authUser!.orgId,
        request.authUser!.sub,
        body,
      );
      return reply.status(201).send(invite);
    },
  });

  app.delete('/current/members/:userId', {
    preHandler: [app.authenticate, app.authorize('org.remove_members')],
    handler: async (request, reply) => {
      const { userId } = request.params as { userId: string };
      await tenancyService.removeMember(request.authUser!.orgId, userId, request.authUser!.sub);
      return reply.status(204).send();
    },
  });

  app.get('/roles', {
    preHandler: [app.authenticate],
    handler: async (_request, reply) => {
      const roles = await tenancyService.listSystemRoles();
      return reply.send({ items: roles });
    },
  });

  // Cross-tenant isolation test endpoint (internal/dev verification)
  app.get('/:orgId/probe', {
    preHandler: [app.authenticate],
    handler: async (request, reply) => {
      const { orgId } = request.params as { orgId: string };

      if (request.authUser!.orgId === orgId) {
        return reply.send({ allowed: true });
      }

      try {
        await tenancyService.assertOrgAccess(orgId, request.authUser!.sub, request.authUser!.isSuperUser);
        return reply.send({ allowed: true });
      } catch (error) {
        if (error instanceof ForbiddenError) {
          return reply.status(403).send({
            type: 'https://fmos.io/errors/forbidden',
            title: 'Forbidden',
            status: 403,
            detail: 'Cross-tenant access denied',
          });
        }
        throw error;
      }
    },
  });
}
