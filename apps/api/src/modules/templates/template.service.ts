import type { PrismaClient } from '@prisma/client';
import type { ApiTemplate } from '@fmos/shared-types';
import type { ApplyTemplateInput, CreateTemplateInput } from '@fmos/shared-validation';
import { NotFoundError, ForbiddenError } from '../../lib/errors.js';
import { SpatialRepository } from '../spatial/spatial.repository.js';
import { buildAttachmentRefV3 } from '../spatial/spatial.validation.js';

export class TemplateService {
  private readonly spatial: SpatialRepository;

  constructor(private readonly prisma: PrismaClient) {
    this.spatial = new SpatialRepository(prisma);
  }

  async create(orgId: string, userId: string, input: CreateTemplateInput) {
    const template = await this.prisma.template.create({
      data: {
        orgId,
        name: input.name,
        description: input.description,
        furnitureType: input.furnitureType,
        createdBy: userId,
        items: {
          create: input.items.map((item, index) => ({
            orgId,
            nodeType: item.nodeType,
            geometry: item.geometry as object,
            metadata: item.metadata as object,
            sortOrder: item.sortOrder ?? index,
          })),
        },
      },
      include: { items: { orderBy: { sortOrder: 'asc' } } },
    });

    return { template: this.toApi(template) };
  }

  async list(orgId: string) {
    const templates = await this.prisma.template.findMany({
      where: { orgId },
      include: { items: { orderBy: { sortOrder: 'asc' } } },
      orderBy: { updatedAt: 'desc' },
    });
    return { items: templates.map((t) => this.toApi(t)) };
  }

  async get(orgId: string, id: string) {
    const template = await this.prisma.template.findFirst({
      where: { id, orgId },
      include: { items: { orderBy: { sortOrder: 'asc' } } },
    });
    if (!template) {
      throw new NotFoundError('Template not found');
    }
    return { template: this.toApi(template) };
  }

  async delete(orgId: string, id: string) {
    const result = await this.prisma.template.deleteMany({ where: { id, orgId } });
    if (result.count === 0) {
      throw new NotFoundError('Template not found');
    }
  }

  async apply(orgId: string, userId: string, projectId: string, templateId: string, input: ApplyTemplateInput) {
    const template = await this.prisma.template.findFirst({
      where: { id: templateId, orgId },
      include: { items: { orderBy: { sortOrder: 'asc' } } },
    });
    if (!template) {
      throw new NotFoundError('Template not found');
    }

    const parent = await this.spatial.findById(orgId, input.parentId);
    if (!parent || parent.projectId !== projectId || parent.nodeType !== 'wall') {
      throw new ForbiddenError('Template must be applied to a wall in the same project');
    }

    const createdNodes = [];
    for (const item of template.items) {
      const geometry = item.geometry as Record<string, unknown>;
      const offsetMm = input.offsetMm ?? (geometry.offsetMm as number) ?? 0;
      const node = await this.spatial.create({
        orgId,
        projectId,
        parentId: input.parentId,
        nodeType: 'module',
        geometry: { ...geometry, offsetMm },
        attachmentRefV3: buildAttachmentRefV3(input.parentId, offsetMm),
        metadata: {
          ...(item.metadata as Record<string, unknown>),
          furnitureType: template.furnitureType,
          templateId: template.id,
        },
      });
      createdNodes.push(this.spatial.toApi(node));
    }

    await this.prisma.auditLedger.create({
      data: {
        orgId,
        userId,
        action: 'template.applied',
        entity: 'template',
        entityId: templateId,
        payload: { projectId, nodeCount: createdNodes.length },
      },
    });

    return { nodes: createdNodes };
  }

  private toApi(template: {
    id: string;
    orgId: string;
    name: string;
    description: string | null;
    furnitureType: string;
    createdAt: Date;
    updatedAt: Date;
    items: Array<{
      id: string;
      nodeType: string;
      geometry: unknown;
      metadata: unknown;
      sortOrder: number;
    }>;
  }): ApiTemplate {
    return {
      id: template.id,
      orgId: template.orgId,
      name: template.name,
      description: template.description,
      furnitureType: template.furnitureType as ApiTemplate['furnitureType'],
      createdAt: template.createdAt.toISOString(),
      updatedAt: template.updatedAt.toISOString(),
      items: template.items.map((item) => ({
        id: item.id,
        nodeType: item.nodeType,
        geometry: item.geometry as Record<string, unknown>,
        metadata: item.metadata as Record<string, unknown>,
        sortOrder: item.sortOrder,
      })),
    };
  }
}
