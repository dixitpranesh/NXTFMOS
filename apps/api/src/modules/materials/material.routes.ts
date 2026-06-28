import type { FastifyInstance } from 'fastify';
import {
  createMaterialSchema,
  updateInventorySchema,
} from '@fmos/shared-validation';
import { MaterialService } from './material.service.js';

export async function materialRoutes(app: FastifyInstance) {
  const service = new MaterialService(app.prisma);

  app.get('/', {
    preHandler: [app.authenticate, app.authorize('projects.read')],
    handler: async (request, reply) => {
      const result = await service.list(request.authUser!.orgId);
      return reply.send(result);
    },
  });

  app.post('/', {
    preHandler: [app.authenticate, app.authorize('materials.manage')],
    handler: async (request, reply) => {
      const body = createMaterialSchema.parse(request.body);
      const result = await service.create(request.authUser!.orgId, body);
      return reply.status(201).send(result);
    },
  });
}

export async function inventoryRoutes(app: FastifyInstance) {
  const service = new MaterialService(app.prisma);

  app.get('/', {
    preHandler: [app.authenticate, app.authorize('materials.manage')],
    handler: async (request, reply) => {
      const result = await service.listInventory(request.authUser!.orgId);
      return reply.send(result);
    },
  });

  app.put('/:materialId', {
    preHandler: [app.authenticate, app.authorize('materials.manage')],
    handler: async (request, reply) => {
      const { materialId } = request.params as { materialId: string };
      const body = updateInventorySchema.parse(request.body);
      const result = await service.updateInventory(
        request.authUser!.orgId,
        materialId,
        body,
      );
      return reply.send(result);
    },
  });
}
