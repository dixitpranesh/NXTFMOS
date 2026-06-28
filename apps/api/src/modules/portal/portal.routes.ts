import type { FastifyInstance } from 'fastify';
import { portalActionSchema } from '@fmos/shared-validation';
import { PortalService } from './portal.service.js';

export async function portalRoutes(app: FastifyInstance) {
  const service = new PortalService(app.prisma, app.log);

  app.get('/:token', {
    config: { rateLimit: { max: 30, timeWindow: '1 minute' } },
    handler: async (request, reply) => {
      const { token } = request.params as { token: string };
      const summary = await service.getSummary(token);
      return reply.send(summary);
    },
  });

  app.post('/:token/otp', {
    config: { rateLimit: { max: 10, timeWindow: '1 hour' } },
    handler: async (request, reply) => {
      const { token } = request.params as { token: string };
      const result = await service.sendOtp(token);
      return reply.send(result);
    },
  });

  app.post('/:token/approve', {
    config: { rateLimit: { max: 20, timeWindow: '15 minutes' } },
    handler: async (request, reply) => {
      const { token } = request.params as { token: string };
      const body = portalActionSchema.parse(request.body);
      const result = await service.approve(token, body);
      return reply.send(result);
    },
  });

  app.post('/:token/reject', {
    config: { rateLimit: { max: 20, timeWindow: '15 minutes' } },
    handler: async (request, reply) => {
      const { token } = request.params as { token: string };
      const body = portalActionSchema.parse(request.body);
      const result = await service.reject(token, body);
      return reply.send(result);
    },
  });
}
