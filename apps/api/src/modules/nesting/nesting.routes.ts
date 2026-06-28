import type { FastifyInstance } from 'fastify';
import type { JwtPayload } from '@fmos/shared-types';
import { optimizeProjectSchema, exportOptimizationSchema } from '@fmos/shared-validation';
import { NestingService } from './nesting.service.js';
import { CncExportService } from '../cnc/cnc-export.service.js';
import { optimizationEvents } from './nesting.events.js';

export async function projectOptimizeRoutes(app: FastifyInstance) {
  const service = new NestingService(app.prisma, app.log);

  app.post('/:id/optimize', {
    preHandler: [app.authenticate, app.authorize('optimization.run')],
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      const body = optimizeProjectSchema.parse(request.body ?? {});
      const result = await service.enqueue(
        request.authUser!.orgId,
        request.authUser!.sub,
        id,
        body,
      );
      return reply.status(202).send(result);
    },
  });

  app.get('/:id/optimization/latest', {
    preHandler: [app.authenticate, app.authorize('optimization.run')],
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      const result = await service.getLatest(request.authUser!.orgId, id);
      return reply.send(result);
    },
  });
}

export async function optimizationRoutes(app: FastifyInstance) {
  const nestingService = new NestingService(app.prisma, app.log);
  const exportService = new CncExportService(app.prisma);

  app.get('/:runId/status', {
    preHandler: [app.authenticate, app.authorize('optimization.run')],
    handler: async (request, reply) => {
      const { runId } = request.params as { runId: string };
      const result = await nestingService.getStatus(request.authUser!.orgId, runId);
      return reply.send(result);
    },
  });

  app.get('/:runId/layout', {
    preHandler: [app.authenticate, app.authorize('optimization.run')],
    handler: async (request, reply) => {
      const { runId } = request.params as { runId: string };
      const result = await nestingService.getLayout(request.authUser!.orgId, runId);
      return reply.send(result);
    },
  });

  app.get('/:runId/export', {
    preHandler: [app.authenticate, app.authorize('manufacturing.export')],
    handler: async (request, reply) => {
      const { runId } = request.params as { runId: string };
      const query = exportOptimizationSchema.parse(request.query);
      const result = await exportService.export(
        request.authUser!.orgId,
        runId,
        query.type,
      );
      return reply.send(result);
    },
  });

  app.get('/:runId/events', {
    handler: async (request, reply) => {
      const { runId } = request.params as { runId: string };
      let orgId: string | undefined;

      const queryToken = (request.query as { access_token?: string }).access_token;
      if (queryToken) {
        try {
          const payload = await app.jwt.verify<JwtPayload>(queryToken);
          if (!payload.permissions.includes('optimization.run')) {
            return reply.status(403).send({ error: 'Forbidden' });
          }
          orgId = payload.orgId;
          request.authUser = payload;
        } catch {
          return reply.status(401).send({ error: 'Invalid token' });
        }
      } else {
        await app.authenticate(request, reply);
        if (reply.sent) {
          return;
        }
        const authorized = request.authUser?.permissions.includes('optimization.run');
        if (!authorized) {
          return reply.status(403).send({ error: 'Forbidden' });
        }
        orgId = request.authUser!.orgId;
      }

      const run = await app.prisma.optimizationRun.findFirst({
        where: { id: runId, orgId },
      });
      if (!run) {
        return reply.status(404).send({ error: 'Optimization run not found' });
      }

      reply.raw.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      });

      const send = (data: unknown) => {
        reply.raw.write(`data: ${JSON.stringify(data)}\n\n`);
      };

      send({
        status: run.status,
        wastePct: run.wastePct?.toNumber() ?? null,
        errorMessage: run.errorMessage,
      });

      if (run.status === 'completed' || run.status === 'failed') {
        reply.raw.end();
        return reply;
      }

      const unsubscribe = optimizationEvents.subscribe(runId, (event) => {
        send(event);
        if (event.status === 'completed' || event.status === 'failed') {
          unsubscribe();
          reply.raw.end();
        }
      });

      request.raw.on('close', () => {
        unsubscribe();
      });

      return reply;
    },
  });
}

export async function exportDownloadRoutes(app: FastifyInstance) {
  const exportService = new CncExportService(app.prisma);

  app.get('/:artifactId/download', {
    preHandler: [app.authenticate, app.authorize('manufacturing.export')],
    handler: async (request, reply) => {
      const { artifactId } = request.params as { artifactId: string };
      const { artifact, buffer } = await exportService.getArtifactFile(
        request.authUser!.orgId,
        artifactId,
      );
      return reply
        .header('Content-Type', artifact.mimeType)
        .header('Content-Disposition', `attachment; filename="${artifact.fileName}"`)
        .send(buffer);
    },
  });
}
