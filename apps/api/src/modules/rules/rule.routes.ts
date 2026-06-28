import type { FastifyInstance } from 'fastify';
import {
  createRuleSchema,
  ruleListQuerySchema,
  updateRuleSchema,
} from '@fmos/shared-validation';
import { RuleService } from './rule.service.js';

export async function adminRuleRoutes(app: FastifyInstance) {
  const service = new RuleService(app.prisma);

  app.get('/', {
    preHandler: [app.authenticate, app.authorize('rules.manage')],
    handler: async (request, reply) => {
      const query = ruleListQuerySchema.parse(request.query);
      const result = await service.list(
        request.authUser!.orgId,
        query.furnitureType,
        query.cursor,
        query.limit,
      );
      return reply.send(result);
    },
  });

  app.post('/', {
    preHandler: [app.authenticate, app.authorize('rules.manage')],
    handler: async (request, reply) => {
      const body = createRuleSchema.parse(request.body);
      const result = await service.create(request.authUser!.orgId, body);
      return reply.status(201).send(result);
    },
  });

  app.put('/:id', {
    preHandler: [app.authenticate, app.authorize('rules.manage')],
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      const body = updateRuleSchema.parse(request.body);
      const result = await service.update(request.authUser!.orgId, id, body);
      return reply.send(result);
    },
  });
}
