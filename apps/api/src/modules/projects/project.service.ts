import type { PrismaClient } from '@prisma/client';
import type { CreateProjectInput, UpdateProjectInput } from '@fmos/shared-validation';
import type { QuoteStatus } from '@fmos/shared-constants';
import { NotFoundError, BusinessRuleError } from '../../lib/errors.js';
import { AuditRepository } from '../identity/identity.repository.js';
import { CapacityService } from '../billing/capacity.service.js';
import { ProjectRepository } from './project.repository.js';

export class ProjectService {
  private readonly projects: ProjectRepository;
  private readonly audit: AuditRepository;
  private readonly capacity: CapacityService;

  constructor(prisma: PrismaClient) {
    this.projects = new ProjectRepository(prisma);
    this.audit = new AuditRepository(prisma);
    this.capacity = new CapacityService(prisma);
  }

  async list(
    orgId: string,
    limit: number,
    cursor?: string,
    filters?: { quoteStatus?: QuoteStatus; search?: string },
  ) {
    const rows = await this.projects.list(orgId, limit, cursor, filters);
    const hasMore = rows.length > limit;
    const items = hasMore ? rows.slice(0, limit) : rows;

    return {
      items: items.map((p) => this.projects.toApi(p)),
      nextCursor: hasMore ? items[items.length - 1].id : null,
    };
  }

  async get(orgId: string, id: string) {
    const project = await this.projects.findById(orgId, id);
    if (!project) {
      throw new NotFoundError('Project not found');
    }

    return {
      project: this.projects.toApi(project),
      quoteStatus: project.quoteStatus,
      editLocked: project.editLocked,
    };
  }

  async create(orgId: string, userId: string, input: CreateProjectInput) {
    const count = await this.projects.count(orgId);
    await this.capacity.checkLimit(orgId, 'projects', count);

    const project = await this.projects.create({
      orgId,
      name: input.name,
      createdBy: userId,
    });

    await this.audit.log({
      orgId,
      userId,
      action: 'project.created',
      entity: 'project',
      entityId: project.id,
    });

    return this.projects.toApi(project);
  }

  async update(orgId: string, userId: string, id: string, input: UpdateProjectInput) {
    const existing = await this.projects.findById(orgId, id);
    if (!existing) {
      throw new NotFoundError('Project not found');
    }

    const project = await this.projects.update(orgId, id, input);

    await this.audit.log({
      orgId,
      userId,
      action: 'project.updated',
      entity: 'project',
      entityId: id,
    });

    return this.projects.toApi(project);
  }

  async delete(orgId: string, userId: string, id: string) {
    const existing = await this.projects.findById(orgId, id);
    if (!existing) {
      throw new NotFoundError('Project not found');
    }
    if (existing.quoteStatus === 'sent_to_factory') {
      throw new BusinessRuleError('Cannot delete project after factory release');
    }

    await this.projects.softDelete(orgId, id);

    await this.audit.log({
      orgId,
      userId,
      action: 'project.deleted',
      entity: 'project',
      entityId: id,
    });
  }
}
