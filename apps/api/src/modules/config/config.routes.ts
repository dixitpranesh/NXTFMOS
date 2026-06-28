import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { PLATFORM_CONFIG_KEYS } from '@fmos/shared-constants';
import { ConfigService } from './config.service.js';

const configKeyParamSchema = z.object({
  key: z.enum(PLATFORM_CONFIG_KEYS),
});

export async function configRoutes(app: FastifyInstance) {
  const service = new ConfigService(app.prisma);

  app.get('/catalog', {
    preHandler: [app.authenticate, app.authorize('projects.read')],
    handler: async (_request, reply) => {
      const result = await service.listCatalog();
      return reply.send(result);
    },
  });

  app.get('/:key', {
    preHandler: [app.authenticate, app.authorize('projects.read')],
    handler: async (request, reply) => {
      const { key } = configKeyParamSchema.parse(request.params);
      const result = await service.getByKey(key);
      return reply.send(result);
    },
  });
}

export async function globalCatalogRoutes(app: FastifyInstance) {
  app.get('/materials', {
    preHandler: [app.authenticate, app.authorize('projects.read')],
    handler: async (request, reply) => {
      const items = await request.server.prisma.globalMaterial.findMany({
        orderBy: { code: 'asc' },
      });
      return reply.send({
        items: items.map((m) => ({
          id: m.id,
          code: m.code,
          name: m.name,
          baseRate: Number(m.baseRate),
          density: m.density ? Number(m.density) : null,
          laminateThickness: m.laminateThickness ? Number(m.laminateThickness) : null,
          metadata: m.metadata,
        })),
      });
    },
  });

  app.get('/hardware', {
    preHandler: [app.authenticate, app.authorize('projects.read')],
    handler: async (request, reply) => {
      const items = await request.server.prisma.hardwareCatalog.findMany({
        where: { orgId: null },
        orderBy: { sku: 'asc' },
      });
      return reply.send({
        items: items.map((h) => ({
          id: h.id,
          sku: h.sku,
          name: h.name,
          unitRate: Number(h.unitRate),
          metadata: h.metadata,
        })),
      });
    },
  });
}
