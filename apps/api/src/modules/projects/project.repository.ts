import type { PrismaClient } from '@prisma/client';
import type { ApiProject } from '@fmos/shared-types';
import type { QuoteStatus } from '@fmos/shared-constants';

export class ProjectRepository {
  constructor(private readonly prisma: PrismaClient) {}

  findById(orgId: string, id: string) {
    return this.prisma.project.findFirst({
      where: { id, orgId, deletedAt: null },
    });
  }

  list(
    orgId: string,
    limit: number,
    cursor?: string,
    filters?: { quoteStatus?: QuoteStatus; search?: string },
  ) {
    return this.prisma.project.findMany({
      where: {
        orgId,
        deletedAt: null,
        ...(filters?.quoteStatus ? { quoteStatus: filters.quoteStatus } : {}),
        ...(filters?.search
          ? { name: { contains: filters.search } }
          : {}),
        ...(cursor ? { id: { gt: cursor } } : {}),
      },
      orderBy: { id: 'asc' },
      take: limit + 1,
    });
  }

  count(orgId: string) {
    return this.prisma.project.count({
      where: { orgId, deletedAt: null },
    });
  }

  create(data: {
    orgId: string;
    name: string;
    createdBy: string;
  }) {
    return this.prisma.project.create({ data });
  }

  update(orgId: string, id: string, data: { name?: string }) {
    return this.prisma.project.update({
      where: { id, orgId },
      data,
    });
  }

  softDelete(orgId: string, id: string) {
    return this.prisma.project.update({
      where: { id, orgId },
      data: { deletedAt: new Date() },
    });
  }

  toApi(project: {
    id: string;
    name: string;
    quoteStatus: string;
    editLocked: boolean;
    createdBy: string;
    version: number;
    createdAt: Date;
    updatedAt: Date;
  }): ApiProject {
    return {
      id: project.id,
      name: project.name,
      quoteStatus: project.quoteStatus as QuoteStatus,
      editLocked: project.editLocked,
      createdBy: project.createdBy,
      version: project.version,
      createdAt: project.createdAt.toISOString(),
      updatedAt: project.updatedAt.toISOString(),
    };
  }
}
