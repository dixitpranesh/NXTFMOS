import type { PrismaClient } from '@prisma/client';
import type { SpatialNodeType } from '@fmos/shared-constants';
import type { CreateSpatialNodeInput, UpdateSpatialNodeInput } from '@fmos/shared-validation';
import { ConflictError, NotFoundError } from '../../lib/errors.js';
import { AuditRepository } from '../identity/identity.repository.js';
import { CapacityService } from '../billing/capacity.service.js';
import { ProjectRepository } from '../projects/project.repository.js';
import { PanelService } from '../panels/panel.service.js';
import { SpatialRepository } from './spatial.repository.js';
import { buildSpatialTree } from './spatial.tree-builder.js';
import {
  parseAndValidateGeometry,
  validateHierarchy,
  validateModuleAttachment,
} from './spatial.validation.js';
import { cacheKeys, cacheTtl, getCacheService } from '../../lib/cache.service.js';

export class SpatialService {
  private readonly spatial: SpatialRepository;
  private readonly projects: ProjectRepository;
  private readonly audit: AuditRepository;
  private readonly capacity: CapacityService;
  private readonly panels: PanelService;

  constructor(prisma: PrismaClient) {
    this.spatial = new SpatialRepository(prisma);
    this.projects = new ProjectRepository(prisma);
    this.audit = new AuditRepository(prisma);
    this.capacity = new CapacityService(prisma);
    this.panels = new PanelService(prisma);
  }

  async getTree(orgId: string, projectId: string) {
    await this.assertProject(orgId, projectId);
    const cache = getCacheService();
    const cacheKey = cacheKeys.spatialTree(orgId, projectId);
    const cached = await cache.get<{ nodes: ReturnType<typeof buildSpatialTree> }>(cacheKey);
    if (cached) {
      return cached;
    }

    const nodes = await this.spatial.findByProject(orgId, projectId);
    const result = {
      nodes: buildSpatialTree(nodes.map((n) => this.spatial.toApi(n))),
    };
    await cache.set(cacheKey, result, cacheTtl.spatialTree);
    return result;
  }

  async createNode(
    orgId: string,
    userId: string,
    projectId: string,
    input: CreateSpatialNodeInput,
  ) {
    await this.assertProject(orgId, projectId);

    let parentType: SpatialNodeType | null = null;
    let parentWallId: string | null = null;

    if (input.parentId) {
      const parent = await this.spatial.findById(orgId, input.parentId);
      if (!parent || parent.projectId !== projectId) {
        throw new NotFoundError('Parent node not found');
      }
      parentType = parent.nodeType as SpatialNodeType;
      if (parent.nodeType === 'wall') {
        parentWallId = parent.id;
      }
    }

    validateHierarchy(input.nodeType, parentType, input.parentId);
    const geometry = parseAndValidateGeometry(input.nodeType, input.geometry);

    if (input.nodeType === 'module') {
      if (!parentWallId) {
        throw new NotFoundError('Module parent wall not found');
      }
      validateModuleAttachment(input, parentWallId);

      const moduleCount = await this.spatial.countModules(orgId);
      await this.capacity.checkLimit(orgId, 'modules', moduleCount);
    }

    const node = await this.spatial.create({
      orgId,
      projectId,
      parentId: input.parentId,
      nodeType: input.nodeType,
      geometry,
      attachmentRefV3: input.attachmentRefV3 ?? null,
      metadata: input.metadata,
    });

    await this.audit.log({
      orgId,
      userId,
      action: 'spatial_node.created',
      entity: 'spatial_node',
      entityId: node.id,
      payload: { nodeType: input.nodeType, projectId },
    });

    let panels: Awaited<ReturnType<PanelService['generateForModule']>>['panels'] | undefined;
    if (input.nodeType === 'module') {
      try {
        const generated = await this.panels.generateForModule(orgId, node.id);
        panels = generated.panels;
      } catch {
        panels = undefined;
      }
    }

    await getCacheService().del(cacheKeys.spatialTree(orgId, projectId));

    return { node: this.spatial.toApi(node), panels };
  }

  async updateNode(orgId: string, userId: string, nodeId: string, input: UpdateSpatialNodeInput) {
    const existing = await this.spatial.findById(orgId, nodeId);
    if (!existing) {
      throw new NotFoundError('Spatial node not found');
    }

    const nodeType = existing.nodeType as SpatialNodeType;
    const geometry = input.geometry
      ? parseAndValidateGeometry(nodeType, input.geometry)
      : undefined;

    if (input.attachmentRefV3 && nodeType === 'module' && existing.parentId) {
      validateModuleAttachment(
        {
          parentId: existing.parentId,
          nodeType: 'module',
          geometry: geometry ?? (existing.geometry as Record<string, unknown>),
          attachmentRefV3: input.attachmentRefV3,
        },
        existing.parentId,
      );
    }

    const result = await this.spatial.update(orgId, nodeId, {
      geometry,
      metadata: input.metadata,
      attachmentRefV3: input.attachmentRefV3,
      version: input.version,
    });

    if (result.count === 0) {
      throw new ConflictError('Version conflict — node was modified by another request');
    }

    const updated = await this.spatial.findById(orgId, nodeId);
    if (!updated) {
      throw new NotFoundError('Spatial node not found after update');
    }

    await this.audit.log({
      orgId,
      userId,
      action: 'spatial_node.updated',
      entity: 'spatial_node',
      entityId: nodeId,
    });

    let panels: Awaited<ReturnType<PanelService['generateForModule']>>['panels'] | undefined;
    if (nodeType === 'module') {
      try {
        const generated = await this.panels.generateForModule(orgId, nodeId);
        panels = generated.panels;
      } catch {
        panels = undefined;
      }
    }

    await getCacheService().del(cacheKeys.spatialTree(orgId, existing.projectId));

    return { node: this.spatial.toApi(updated), panels };
  }

  async deleteNode(orgId: string, userId: string, nodeId: string) {
    const existing = await this.spatial.findById(orgId, nodeId);
    if (!existing) {
      throw new NotFoundError('Spatial node not found');
    }

    await this.spatial.delete(orgId, nodeId);

    await getCacheService().del(cacheKeys.spatialTree(orgId, existing.projectId));

    await this.audit.log({
      orgId,
      userId,
      action: 'spatial_node.deleted',
      entity: 'spatial_node',
      entityId: nodeId,
    });
  }

  private async assertProject(orgId: string, projectId: string) {
    const project = await this.projects.findById(orgId, projectId);
    if (!project) {
      throw new NotFoundError('Project not found');
    }
    return project;
  }
}
