import type { FastifyInstance } from 'fastify';
import type { SpatialNodeType } from '@fmos/shared-constants';
import { SPATIAL_CHILD_RULES } from '@fmos/shared-constants';
import {
  createSpatialNodeSchema,
  updateSpatialNodeSchema,
} from '@fmos/shared-validation';
import { SpatialService } from './spatial.service.js';
import {
  editLockGuardForNode,
  editLockGuardForProject,
} from '../../middleware/edit-lock-guard.js';

function authorizeNodeCreate(nodeType: SpatialNodeType) {
  return nodeType === 'module' ? 'modules.create' : 'projects.update';
}

export async function spatialRoutes(app: FastifyInstance) {
  const spatialService = new SpatialService(app.prisma);

  app.get('/:id/tree', {
    preHandler: [app.authenticate, app.authorize('projects.read')],
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      const tree = await spatialService.getTree(request.authUser!.orgId, id);
      return reply.send(tree);
    },
  });

  app.post('/:id/nodes', {
    preHandler: [
      app.authenticate,
      async (request, reply) => {
        const body = createSpatialNodeSchema.parse(request.body);
        const permission = authorizeNodeCreate(body.nodeType);
        await app.authorize(permission)(request, reply);
      },
      editLockGuardForProject('id'),
    ],
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      const body = createSpatialNodeSchema.parse(request.body);
      const result = await spatialService.createNode(
        request.authUser!.orgId,
        request.authUser!.sub,
        id,
        body,
      );
      return reply.status(201).send(result);
    },
  });
}

export async function spatialNodeRoutes(app: FastifyInstance) {
  const spatialService = new SpatialService(app.prisma);

  app.patch('/:id', {
    preHandler: [
      app.authenticate,
      app.authorize('modules.update'),
      editLockGuardForNode,
    ],
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      const body = updateSpatialNodeSchema.parse(request.body);
      const result = await spatialService.updateNode(
        request.authUser!.orgId,
        request.authUser!.sub,
        id,
        body,
      );
      return reply.send(result);
    },
  });

  app.delete('/:id', {
    preHandler: [
      app.authenticate,
      app.authorize('modules.delete'),
      editLockGuardForNode,
    ],
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      await spatialService.deleteNode(request.authUser!.orgId, request.authUser!.sub, id);
      return reply.status(204).send();
    },
  });

  app.get('/child-types/:parentType', {
    preHandler: [app.authenticate, app.authorize('projects.read')],
    handler: async (request, reply) => {
      const { parentType } = request.params as { parentType: SpatialNodeType };
      return reply.send({ childTypes: SPATIAL_CHILD_RULES[parentType] ?? [] });
    },
  });
}
