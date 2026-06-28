import { createReadStream } from 'node:fs';
import { access } from 'node:fs/promises';
import { join, basename } from 'node:path';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import {
  DEFAULT_LEGACY_LAMINATE_ASSETS_PATH,
  LAMINATE_FILES_ROUTE,
} from '@fmos/shared-constants';
import { laminateListQuerySchema } from '@fmos/shared-validation';
import { env } from '../../config/env.js';
import { LaminateService } from './laminate.service.js';
import { resolveLaminateFilename } from './laminate.mapper.js';

const idParamSchema = z.object({
  id: z.string().min(1).max(100),
});

const fileParamSchema = z.object({
  filename: z.string().min(1).max(255),
});

function getAssetsPath(): string {
  return env.LEGACY_LAMINATE_ASSETS_PATH ?? DEFAULT_LEGACY_LAMINATE_ASSETS_PATH;
}

function contentTypeFor(filename: string): string {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  return 'application/octet-stream';
}

export async function laminateRoutes(app: FastifyInstance) {
  const service = new LaminateService(app.prisma, env.LAMINATE_IMAGE_URL_PREFIX);

  app.get('/', {
    preHandler: [app.authenticate, app.authorize('projects.read')],
    handler: async (request, reply) => {
      const query = laminateListQuerySchema.parse(request.query);
      const result = await service.list(query);
      return reply.send(result);
    },
  });

  app.get('/brands', {
    preHandler: [app.authenticate, app.authorize('projects.read')],
    handler: async (_request, reply) => {
      const brands = await service.getBrands();
      return reply.send({ brands });
    },
  });

  app.get('/:id', {
    preHandler: [app.authenticate, app.authorize('projects.read')],
    handler: async (request, reply) => {
      const { id } = idParamSchema.parse(request.params);
      const laminate = await service.getById(id);
      if (!laminate) {
        return reply.status(404).send({
          type: 'about:blank',
          title: 'Not Found',
          status: 404,
          detail: `Laminate ${id} not found`,
        });
      }
      return reply.send(laminate);
    },
  });
}

/** Public read-only laminate image files (catalog swatches). */
export async function laminateFileRoutes(app: FastifyInstance) {
  const assetsPath = getAssetsPath();

  app.get('/:filename', async (request, reply) => {
    const { filename } = fileParamSchema.parse(request.params);
    const safeName = basename(resolveLaminateFilename(filename));
    if (safeName !== filename && safeName !== decodeURIComponent(filename)) {
      return reply.status(400).send({
        type: 'about:blank',
        title: 'Bad Request',
        status: 400,
        detail: 'Invalid filename',
      });
    }

    const filePath = join(assetsPath, safeName);
    try {
      await access(filePath);
    } catch {
      return reply.status(404).send({
        type: 'about:blank',
        title: 'Not Found',
        status: 404,
        detail: `Image ${safeName} not found`,
      });
    }

    reply.header('Cache-Control', 'public, max-age=86400');
    return reply.type(contentTypeFor(safeName)).send(createReadStream(filePath));
  });
}

export { LAMINATE_FILES_ROUTE };
