import type { FastifyInstance } from 'fastify';
import { PanelService } from './panel.service.js';
import { editLockGuardForNode } from '../../middleware/edit-lock-guard.js';

export async function modulePanelRoutes(app: FastifyInstance) {
  const service = new PanelService(app.prisma);

  app.post('/:id/generate-panels', {
    preHandler: [
      app.authenticate,
      app.authorize('manufacturing.run'),
      editLockGuardForNode,
    ],
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      const result = await service.generateForModule(request.authUser!.orgId, id);
      return reply.send(result);
    },
  });

  app.get('/:id/panels', {
    preHandler: [app.authenticate, app.authorize('modules.read')],
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      const result = await service.getModulePanels(request.authUser!.orgId, id);
      return reply.send(result);
    },
  });
}
