import type { FastifyInstance } from 'fastify';
import type { JwtPayload } from '@fmos/shared-types';
import {
  createApiKeySchema,
  createWebhookSchema,
  updateWebhookSchema,
} from '@fmos/shared-validation';
import { ApiKeyService } from './api-key.service.js';
import { WebhookService } from './webhook.service.js';
import { projectEvents } from './project-events.bus.js';

export async function apiKeyRoutes(app: FastifyInstance) {
  const service = new ApiKeyService(app.prisma);

  app.post('/', {
    preHandler: [app.authenticate, app.authorize('org.manage')],
    handler: async (request, reply) => {
      const body = createApiKeySchema.parse(request.body);
      const result = await service.create(
        request.authUser!.orgId,
        request.authUser!.sub,
        body.name,
        body.scopes,
      );
      return reply.status(201).send(result);
    },
  });

  app.get('/', {
    preHandler: [app.authenticate, app.authorize('org.manage')],
    handler: async (request, reply) => {
      const result = await service.list(request.authUser!.orgId);
      return reply.send(result);
    },
  });

  app.delete('/:id', {
    preHandler: [app.authenticate, app.authorize('org.manage')],
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      await service.revoke(request.authUser!.orgId, id);
      return reply.status(204).send();
    },
  });
}

export async function webhookRoutes(app: FastifyInstance) {
  const service = new WebhookService(app.prisma);

  app.post('/', {
    preHandler: [app.authenticate, app.authorize('org.manage')],
    handler: async (request, reply) => {
      const body = createWebhookSchema.parse(request.body);
      const result = await service.create(request.authUser!.orgId, body);
      return reply.status(201).send(result);
    },
  });

  app.get('/', {
    preHandler: [app.authenticate, app.authorize('org.manage')],
    handler: async (request, reply) => {
      const result = await service.list(request.authUser!.orgId);
      return reply.send(result);
    },
  });

  app.patch('/:id', {
    preHandler: [app.authenticate, app.authorize('org.manage')],
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      const body = updateWebhookSchema.parse(request.body);
      const result = await service.update(request.authUser!.orgId, id, body);
      return reply.send(result);
    },
  });

  app.delete('/:id', {
    preHandler: [app.authenticate, app.authorize('org.manage')],
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      await service.delete(request.authUser!.orgId, id);
      return reply.status(204).send();
    },
  });

  app.get('/:id/deliveries', {
    preHandler: [app.authenticate, app.authorize('org.manage')],
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      const result = await service.listDeliveries(request.authUser!.orgId, id);
      return reply.send(result);
    },
  });

  app.post('/:id/test', {
    preHandler: [app.authenticate, app.authorize('org.manage')],
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      const result = await service.test(request.authUser!.orgId, id);
      return reply.send(result);
    },
  });
}

export async function projectEventsRoutes(app: FastifyInstance) {
  app.get('/:id/events', {
    handler: async (request, reply) => {
      const { id: projectId } = request.params as { id: string };
      let orgId: string;

      const queryToken = (request.query as { access_token?: string }).access_token;
      if (queryToken) {
        try {
          const payload = await app.jwt.verify<JwtPayload>(queryToken);
          if (!payload.permissions.includes('projects.read')) {
            return reply.status(403).send({ error: 'Forbidden' });
          }
          orgId = payload.orgId;
        } catch {
          return reply.status(401).send({ error: 'Invalid token' });
        }
      } else {
        await app.authenticate(request, reply);
        if (reply.sent) {
          return;
        }
        if (!request.authUser?.permissions.includes('projects.read')) {
          return reply.status(403).send({ error: 'Forbidden' });
        }
        orgId = request.authUser.orgId;
      }

      const project = await app.prisma.project.findFirst({
        where: { id: projectId, orgId, deletedAt: null },
      });
      if (!project) {
        return reply.status(404).send({ error: 'Project not found' });
      }

      reply.raw.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      });

      const send = (data: unknown) => {
        reply.raw.write(`data: ${JSON.stringify(data)}\n\n`);
      };

      send({ type: 'connected', projectId });

      const unsubscribe = projectEvents.subscribe(projectId, (event) => {
        send(event);
      });

      request.raw.on('close', () => {
        unsubscribe();
      });

      return reply;
    },
  });
}

export function createWebhookDispatcher(prisma: FastifyInstance['prisma']) {
  return new WebhookService(prisma);
}
