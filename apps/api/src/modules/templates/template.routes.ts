import type { FastifyInstance } from 'fastify';
import { createTemplateSchema, applyTemplateSchema } from '@fmos/shared-validation';
import { TemplateService } from './template.service.js';

export async function templateRoutes(app: FastifyInstance) {
  const service = new TemplateService(app.prisma);

  app.post('/', {
    preHandler: [app.authenticate, app.authorize('templates.create')],
    handler: async (request, reply) => {
      const body = createTemplateSchema.parse(request.body);
      const result = await service.create(request.authUser!.orgId, request.authUser!.sub, body);
      return reply.status(201).send(result);
    },
  });

  app.get('/', {
    preHandler: [app.authenticate, app.authorize('templates.read')],
    handler: async (request, reply) => {
      const result = await service.list(request.authUser!.orgId);
      return reply.send(result);
    },
  });

  app.get('/:id', {
    preHandler: [app.authenticate, app.authorize('templates.read')],
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      const result = await service.get(request.authUser!.orgId, id);
      return reply.send(result);
    },
  });

  app.delete('/:id', {
    preHandler: [app.authenticate, app.authorize('templates.create')],
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      await service.delete(request.authUser!.orgId, id);
      return reply.status(204).send();
    },
  });

  app.post('/:id/apply', {
    preHandler: [app.authenticate, app.authorize('modules.create')],
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      const body = applyTemplateSchema.parse(request.body);
      const result = await service.apply(
        request.authUser!.orgId,
        request.authUser!.sub,
        body.projectId,
        id,
        body,
      );
      return reply.status(201).send(result);
    },
  });
}
