import type { FastifyInstance } from 'fastify';
import { billingCheckoutSchema } from '@fmos/shared-validation';
import type { SubscriptionPlanCode } from '@fmos/shared-constants';
import { BillingService } from './billing.service.js';

export async function billingRoutes(app: FastifyInstance) {
  const service = new BillingService(app.prisma);

  app.get('/subscription', {
    preHandler: [app.authenticate, app.authorize('billing.manage')],
    handler: async (request, reply) => {
      const result = await service.getSubscription(request.authUser!.orgId);
      return reply.send(result);
    },
  });

  app.post('/checkout', {
    preHandler: [app.authenticate, app.authorize('billing.manage')],
    handler: async (request, reply) => {
      const body = billingCheckoutSchema.parse(request.body);
      const result = await service.checkout(
        request.authUser!.orgId,
        request.authUser!.sub,
        body,
      );
      return reply.send(result);
    },
  });

  app.post('/checkout/complete', {
    preHandler: [app.authenticate, app.authorize('billing.manage')],
    handler: async (request, reply) => {
      const body = billingCheckoutSchema.parse(request.body);
      const result = await service.completeStubCheckout(
        request.authUser!.orgId,
        request.authUser!.sub,
        body.planCode as SubscriptionPlanCode,
      );
      return reply.send(result);
    },
  });

  app.get('/invoices', {
    preHandler: [app.authenticate, app.authorize('billing.manage')],
    handler: async (request, reply) => {
      const result = await service.listInvoices(request.authUser!.orgId);
      return reply.send(result);
    },
  });

  app.post('/dunning/schedule', {
    preHandler: [app.authenticate, app.authorize('billing.manage')],
    handler: async (request, reply) => {
      const result = await service.scheduleDunning(request.authUser!.orgId);
      return reply.send(result);
    },
  });

  app.post('/dunning/process', {
    preHandler: [app.authenticate, app.authorize('billing.manage')],
    handler: async (_request, reply) => {
      const result = await service.processDueDunning();
      return reply.send(result);
    },
  });
}

export async function paymentWebhookRoutes(app: FastifyInstance) {
  const service = new BillingService(app.prisma);

  app.post('/payment', {
    handler: async (request, reply) => {
      const payload = JSON.stringify(request.body ?? {});
      const signature = request.headers['x-payment-signature'] as string | undefined;
      const provider = (await import('./payment.provider.js')).createPaymentProvider();
      if (!provider.verifyWebhookSignature(payload, signature)) {
        return reply.status(401).send({ error: 'Invalid signature' });
      }
      void service;
      return reply.send({ received: true });
    },
  });
}
