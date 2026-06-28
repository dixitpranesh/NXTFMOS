import type { FastifyInstance } from 'fastify';
import { paginationQuerySchema } from '@fmos/shared-validation';
import { GdprService } from './gdpr.service.js';

export async function gdprRoutes(app: FastifyInstance) {
  const service = new GdprService(app.prisma);

  app.post('/current/export', {
    preHandler: [app.authenticate, app.authorize('billing.manage')],
    handler: async (request, reply) => {
      const result = await service.startExport(request.authUser!.orgId, request.authUser!.sub);
      return reply.status(202).send(result);
    },
  });

  app.get('/current/export/:jobId', {
    preHandler: [app.authenticate, app.authorize('billing.manage')],
    handler: async (request, reply) => {
      const { jobId } = request.params as { jobId: string };
      const result = await service.getJob(request.authUser!.orgId, jobId);
      return reply.send(result);
    },
  });

  app.get('/current/export/:jobId/download', {
    preHandler: [app.authenticate, app.authorize('billing.manage')],
    handler: async (request, reply) => {
      const { jobId } = request.params as { jobId: string };
      const { buffer, fileName } = await service.getExportFile(
        request.authUser!.orgId,
        jobId,
      );
      return reply
        .header('Content-Type', 'application/json')
        .header('Content-Disposition', `attachment; filename="${fileName}"`)
        .send(buffer);
    },
  });

  app.delete('/current', {
    preHandler: [app.authenticate, app.authorize('billing.manage')],
    handler: async (request, reply) => {
      const result = await service.scheduleErasure(
        request.authUser!.orgId,
        request.authUser!.sub,
      );
      return reply.status(202).send(result);
    },
  });
}

export async function platformRoutes(app: FastifyInstance) {
  app.get('/audit-log', {
    preHandler: [app.authenticate],
    handler: async (request, reply) => {
      if (!request.authUser?.isSuperUser) {
        return reply.status(403).send({ detail: 'Super user required' });
      }

      const query = paginationQuerySchema.parse(request.query);
      const orgId = (request.query as { orgId?: string }).orgId;

      const entries = await app.prisma.auditLedger.findMany({
        where: orgId ? { orgId } : undefined,
        orderBy: { createdAt: 'desc' },
        take: query.limit + 1,
        ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
      });

      const hasMore = entries.length > query.limit;
      const items = hasMore ? entries.slice(0, query.limit) : entries;

      return reply.send({
        items: items.map((e) => ({
          id: e.id,
          orgId: e.orgId,
          userId: e.userId,
          action: e.action,
          entity: e.entity,
          entityId: e.entityId,
          payload: e.payload as Record<string, unknown> | null,
          createdAt: e.createdAt.toISOString(),
        })),
        nextCursor: hasMore ? items[items.length - 1]!.id : null,
      });
    },
  });

  app.post('/users/:id/unlock', {
    preHandler: [app.authenticate],
    handler: async (request, reply) => {
      if (!request.authUser?.isSuperUser) {
        return reply.status(403).send({ detail: 'Super user required' });
      }

      const { id } = request.params as { id: string };
      await app.prisma.user.update({
        where: { id },
        data: { lockedAt: null },
      });

      return reply.send({ unlocked: true, userId: id });
    },
  });
}
