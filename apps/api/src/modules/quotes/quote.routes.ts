import type { FastifyInstance } from 'fastify';
import {
  createPortalLinkSchema,
  createQuoteSchema,
  transitionQuoteSchema,
} from '@fmos/shared-validation';
import { QuoteService } from './quote.service.js';

export async function quoteRoutes(app: FastifyInstance) {
  const service = new QuoteService(app.prisma, app.log);

  app.post('/:id/transition', {
    preHandler: [app.authenticate, app.authorize('projects.update')],
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      const body = transitionQuoteSchema.parse(request.body);
      const idempotencyKey = request.headers['idempotency-key'] as string | undefined;
      const result = await service.transition(
        request.authUser!.orgId,
        request.authUser!.sub,
        id,
        body,
        idempotencyKey,
      );
      return reply.send(result);
    },
  });

  app.get('/:id/history', {
    preHandler: [app.authenticate, app.authorize('projects.read')],
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      const result = await service.getHistory(request.authUser!.orgId, id);
      return reply.send(result);
    },
  });

  app.post('/:id/portal-link', {
    preHandler: [app.authenticate, app.authorize('projects.update')],
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      const body = createPortalLinkSchema.parse(request.body);
      const result = await service.createPortalLink(
        request.authUser!.orgId,
        request.authUser!.sub,
        id,
        body,
      );
      return reply.status(201).send(result);
    },
  });
}

export async function projectQuoteRoutes(app: FastifyInstance) {
  const service = new QuoteService(app.prisma, app.log);

  app.get('/:id/quotes/active', {
    preHandler: [app.authenticate, app.authorize('projects.read')],
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      const result = await service.getActiveQuote(request.authUser!.orgId, id);
      return reply.send(result);
    },
  });

  app.post('/:id/quotes', {
    preHandler: [app.authenticate, app.authorize('projects.update')],
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      const body = createQuoteSchema.parse(request.body ?? {});
      const result = await service.createFromProject(
        request.authUser!.orgId,
        request.authUser!.sub,
        id,
        body,
      );
      return reply.status(201).send(result);
    },
  });
}
