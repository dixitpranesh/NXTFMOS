import type { FastifyInstance } from 'fastify';
import {
  createProjectSchema,
  projectListQuerySchema,
  updateProjectSchema,
} from '@fmos/shared-validation';
import { ProjectService } from './project.service.js';
import { editLockGuardForProject } from '../../middleware/edit-lock-guard.js';

export async function projectRoutes(app: FastifyInstance) {
  const projectService = new ProjectService(app.prisma);

  app.get('/', {
    preHandler: [app.authenticate, app.authorize('projects.read')],
    handler: async (request, reply) => {
      const query = projectListQuerySchema.parse(request.query);
      const result = await projectService.list(
        request.authUser!.orgId,
        query.limit,
        query.cursor,
        { quoteStatus: query.quoteStatus, search: query.search },
      );
      return reply.send(result);
    },
  });

  app.post('/', {
    preHandler: [app.authenticate, app.authorize('projects.create')],
    handler: async (request, reply) => {
      const body = createProjectSchema.parse(request.body);
      const project = await projectService.create(
        request.authUser!.orgId,
        request.authUser!.sub,
        body,
      );
      return reply.status(201).send({ project });
    },
  });

  app.get('/:id', {
    preHandler: [app.authenticate, app.authorize('projects.read')],
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      const result = await projectService.get(request.authUser!.orgId, id);
      return reply.send(result);
    },
  });

  app.patch('/:id', {
    preHandler: [
      app.authenticate,
      app.authorize('projects.update'),
      editLockGuardForProject('id'),
    ],
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      const body = updateProjectSchema.parse(request.body);
      const project = await projectService.update(
        request.authUser!.orgId,
        request.authUser!.sub,
        id,
        body,
      );
      return reply.send({ project });
    },
  });

  app.delete('/:id', {
    preHandler: [app.authenticate, app.authorize('projects.delete')],
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      await projectService.delete(request.authUser!.orgId, request.authUser!.sub, id);
      return reply.status(204).send();
    },
  });
}
