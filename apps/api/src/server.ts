import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import cookie from '@fastify/cookie';
import jwt from '@fastify/jwt';
import rateLimit from '@fastify/rate-limit';
import { env } from './config/env.js';
import { createPrismaClient } from './lib/prisma.js';
import { errorHandler } from './lib/error-handler.js';
import authPlugin from './plugins/auth.plugin.js';
import rbacPlugin from './plugins/rbac.plugin.js';
import { identityRoutes } from './modules/identity/identity.routes.js';
import { tenancyRoutes } from './modules/tenancy/tenancy.routes.js';
import { projectRoutes } from './modules/projects/project.routes.js';
import { projectQuoteRoutes } from './modules/quotes/quote.routes.js';
import { quoteRoutes } from './modules/quotes/quote.routes.js';
import { portalRoutes } from './modules/portal/portal.routes.js';
import { billingRoutes, paymentWebhookRoutes } from './modules/billing/billing.routes.js';
import { spatialRoutes, spatialNodeRoutes } from './modules/spatial/spatial.routes.js';
import { materialRoutes, inventoryRoutes } from './modules/materials/material.routes.js';
import { adminRuleRoutes } from './modules/rules/rule.routes.js';
import { modulePanelRoutes } from './modules/panels/panel.routes.js';

export async function buildServer() {
  const app = Fastify({
    logger: {
      level: env.isTest ? 'silent' : env.isDevelopment ? 'info' : 'warn',
    },
    genReqId: () => crypto.randomUUID(),
  });

  const prisma = createPrismaClient(env);
  app.decorate('prisma', prisma);

  app.addHook('onRequest', async (request, reply) => {
    reply.header('X-Correlation-Id', request.id);
  });

  app.setErrorHandler(errorHandler);

  await app.register(helmet, { contentSecurityPolicy: false });
  await app.register(cors, {
    origin: env.CORS_ORIGIN,
    credentials: true,
  });
  await app.register(cookie, { secret: env.COOKIE_SECRET });
  await app.register(jwt, {
    secret: {
      private: env.JWT_PRIVATE_KEY,
      public: env.JWT_PUBLIC_KEY,
    },
    sign: { algorithm: 'RS256' },
  });
  await app.register(rateLimit, {
    max: 100,
    timeWindow: '1 minute',
  });
  await app.register(authPlugin);
  await app.register(rbacPlugin);

  app.get('/health', async () => ({ status: 'ok', service: 'fmos-api' }));

  await app.register(
    async (authScope) => {
      await authScope.register(identityRoutes);
    },
    { prefix: '/v1/auth' },
  );

  await app.register(
    async (orgScope) => {
      await orgScope.register(tenancyRoutes);
    },
    { prefix: '/v1/organizations' },
  );

  await app.register(
    async (scope) => {
      await scope.register(projectRoutes);
      await scope.register(projectQuoteRoutes);
      await scope.register(spatialRoutes);
    },
    { prefix: '/v1/projects' },
  );

  await app.register(
    async (scope) => {
      await scope.register(spatialNodeRoutes);
    },
    { prefix: '/v1/nodes' },
  );

  await app.register(
    async (scope) => {
      await scope.register(modulePanelRoutes);
    },
    { prefix: '/v1/modules' },
  );

  await app.register(
    async (scope) => {
      await scope.register(materialRoutes);
    },
    { prefix: '/v1/materials' },
  );

  await app.register(
    async (scope) => {
      await scope.register(inventoryRoutes);
    },
    { prefix: '/v1/inventory' },
  );

  await app.register(
    async (scope) => {
      await scope.register(adminRuleRoutes);
    },
    { prefix: '/v1/admin/rules' },
  );

  await app.register(
    async (scope) => {
      await scope.register(quoteRoutes);
    },
    { prefix: '/v1/quotes' },
  );

  await app.register(
    async (scope) => {
      await scope.register(portalRoutes);
    },
    { prefix: '/v1/portal' },
  );

  await app.register(
    async (scope) => {
      await scope.register(billingRoutes);
    },
    { prefix: '/v1/billing' },
  );

  await app.register(
    async (scope) => {
      await scope.register(paymentWebhookRoutes);
    },
    { prefix: '/v1/webhooks' },
  );

  app.addHook('onClose', async () => {
    await prisma.$disconnect();
  });

  return app;
}

async function start() {
  const app = await buildServer();

  try {
    await app.listen({ port: env.API_PORT, host: env.API_HOST });
    app.log.info(`FMOS API listening on http://${env.API_HOST}:${env.API_PORT}`);
  } catch (error) {
    app.log.error(error);
    process.exit(1);
  }
}

import { fileURLToPath } from 'node:url';

const isDirectRun = process.argv[1] === fileURLToPath(import.meta.url);

if (isDirectRun) {
  start();
}

export { start };
