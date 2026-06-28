import type { FastifyInstance } from 'fastify';
import { REFRESH_TOKEN_COOKIE } from '@fmos/shared-constants';
import {
  acceptInviteSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
} from '@fmos/shared-validation';
import { AuthService } from './identity.service.js';

export async function identityRoutes(app: FastifyInstance) {
  const authService = new AuthService(app.prisma, app);

  app.post('/register', {
    config: { rateLimit: { max: 10, timeWindow: '1 minute' } },
    handler: async (request, reply) => {
      const body = registerSchema.parse(request.body);
      const result = await authService.register(body, reply);
      return reply.status(201).send(result);
    },
  });

  app.post('/login', {
    config: { rateLimit: { max: 10, timeWindow: '1 minute' } },
    handler: async (request, reply) => {
      const body = loginSchema.parse(request.body);
      const result = await authService.login(body, reply);
      return reply.send(result);
    },
  });

  app.post('/refresh', {
    handler: async (request, reply) => {
      const refreshToken = request.cookies[REFRESH_TOKEN_COOKIE];
      if (!refreshToken) {
        return reply.status(401).send({ title: 'Unauthorized', status: 401 });
      }
      const result = await authService.refresh(refreshToken, reply);
      return reply.send(result);
    },
  });

  app.post('/logout', {
    preHandler: [app.authenticate],
    handler: async (request, reply) => {
      const refreshToken = request.cookies[REFRESH_TOKEN_COOKIE];
      await authService.logout(request.authUser!.sub, refreshToken, reply);
      return reply.status(204).send();
    },
  });

  app.post('/forgot-password', {
    config: { rateLimit: { max: 5, timeWindow: '1 hour' } },
    handler: async (request, reply) => {
      forgotPasswordSchema.parse(request.body);
      // Email delivery deferred to Phase 3 (GAP-06)
      return reply.status(204).send();
    },
  });

  app.post('/accept-invite', {
    handler: async (request, reply) => {
      const body = acceptInviteSchema.parse(request.body);
      const result = await authService.acceptInvite(body, reply);
      return reply.status(201).send(result);
    },
  });
}
