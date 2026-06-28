import type { FastifyInstance } from 'fastify';
import {
  bomCompareSchema,
  createProjectSchema,
  projectListQuerySchema,
  updateProjectSchema,
} from '@fmos/shared-validation';
import { ProjectService } from './project.service.js';
import { editLockGuardForProject } from '../../middleware/edit-lock-guard.js';
import { RuleEngineService } from '../panels/panel.service.js';
import { BomService } from '../bom/bom.service.js';
import { FloorPlanExportService } from '../export/floor-plan.service.js';
import { floorPlanExportSchema } from '@fmos/shared-validation';
import { emitValidationComplete } from '../integrations/integration-events.js';

export async function projectRoutes(app: FastifyInstance) {
  const projectService = new ProjectService(app.prisma);
  const ruleEngine = new RuleEngineService(app.prisma);
  const bomService = new BomService(app.prisma);
  const floorPlanService = new FloorPlanExportService(app.prisma);

  app.get('/', {
    preHandler: [app.authenticate, app.authorize('projects.read')],
    handler: async (request, reply) => {
      const query = projectListQuerySchema.parse(request.query);
      const result = await projectService.list(
        request.authUser!.orgId,
        query.limit,
        query.cursor,
        { quoteStatus: query.quoteStatus, search: query.search },
      );
      return reply.send(result);
    },
  });

  app.post('/', {
    preHandler: [app.authenticate, app.authorize('projects.create')],
    handler: async (request, reply) => {
      const body = createProjectSchema.parse(request.body);
      const project = await projectService.create(
        request.authUser!.orgId,
        request.authUser!.sub,
        body,
      );
      return reply.status(201).send({ project });
    },
  });

  app.get('/:id', {
    preHandler: [app.authenticate, app.authorize('projects.read')],
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      const result = await projectService.get(request.authUser!.orgId, id);
      return reply.send(result);
    },
  });

  app.patch('/:id', {
    preHandler: [
      app.authenticate,
      app.authorize('projects.update'),
      editLockGuardForProject('id'),
    ],
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      const body = updateProjectSchema.parse(request.body);
      const project = await projectService.update(
        request.authUser!.orgId,
        request.authUser!.sub,
        id,
        body,
      );
      return reply.send({ project });
    },
  });

  app.delete('/:id', {
    preHandler: [app.authenticate, app.authorize('projects.delete')],
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      await projectService.delete(request.authUser!.orgId, request.authUser!.sub, id);
      return reply.status(204).send();
    },
  });

  app.post('/:id/validate', {
    preHandler: [app.authenticate, app.authorize('manufacturing.run')],
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      const orgId = request.authUser!.orgId;
      const result = await ruleEngine.validateProject(orgId, id);
      await emitValidationComplete(orgId, id, result.passed, result.panelCount);
      return reply.send(result);
    },
  });

  app.get('/:id/bom', {
    preHandler: [app.authenticate, app.authorize('projects.read')],
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      const bom = await bomService.generate(request.authUser!.orgId, id);
      return reply.send(bom);
    },
  });

  app.post('/:id/bom/compare', {
    preHandler: [app.authenticate, app.authorize('projects.read')],
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      const body = bomCompareSchema.parse(request.body);
      const result = await bomService.comparePreview(
        request.authUser!.orgId,
        request.authUser!.sub,
        id,
        body,
      );
      return reply.send(result);
    },
  });

  app.get('/:id/export', {
    preHandler: [app.authenticate, app.authorize('projects.read')],
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      const query = floorPlanExportSchema.parse(request.query);
      const result = await floorPlanService.export(
        request.authUser!.orgId,
        id,
        query.format,
      );

      if (result.isBinary) {
        return reply
          .header('Content-Type', result.mimeType)
          .header('Content-Disposition', `attachment; filename="${result.fileName}"`)
          .send(result.content as Buffer);
      }

      return reply
        .header('Content-Type', result.mimeType)
        .header('Content-Disposition', `attachment; filename="${result.fileName}"`)
        .send(result.content as string);
    },
  });
}
