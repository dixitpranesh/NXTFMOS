import type { PrismaClient } from '@prisma/client';
import type { ApiSpatialNode } from '@fmos/shared-types';
import type { SpatialNodeType } from '@fmos/shared-constants';

export class SpatialRepository {
  constructor(private readonly prisma: PrismaClient) {}

  findById(orgId: string, id: string) {
    return this.prisma.spatialNode.findFirst({
      where: { id, orgId },
    });
  }

  findByProject(orgId: string, projectId: string) {
    return this.prisma.spatialNode.findMany({
      where: { orgId, projectId },
      orderBy: { createdAt: 'asc' },
    });
  }

  create(data: {
    orgId: string;
    projectId: string;
    parentId: string | null;
    nodeType: string;
    geometry: object;
    attachmentRefV3?: string | null;
    metadata?: object;
  }) {
    return this.prisma.spatialNode.create({
      data: {
        orgId: data.orgId,
        projectId: data.projectId,
        parentId: data.parentId,
        nodeType: data.nodeType,
        geometry: data.geometry,
        attachmentRefV3: data.attachmentRefV3 ?? null,
        metadata: data.metadata ?? {},
      },
    });
  }

  update(
    orgId: string,
    id: string,
    data: {
      geometry?: object;
      metadata?: object;
      attachmentRefV3?: string | null;
      version: number;
    },
  ) {
    return this.prisma.spatialNode.updateMany({
      where: { id, orgId, version: data.version },
      data: {
        ...(data.geometry !== undefined ? { geometry: data.geometry } : {}),
        ...(data.metadata !== undefined ? { metadata: data.metadata } : {}),
        ...(data.attachmentRefV3 !== undefined
          ? { attachmentRefV3: data.attachmentRefV3 }
          : {}),
        version: { increment: 1 },
      },
    });
  }

  delete(orgId: string, id: string) {
    return this.prisma.spatialNode.delete({
      where: { id, orgId },
    });
  }

  countModules(orgId: string) {
    return this.prisma.spatialNode.count({
      where: { orgId, nodeType: 'module' },
    });
  }

  toApi(node: {
    id: string;
    orgId: string;
    projectId: string;
    parentId: string | null;
    nodeType: string;
    geometry: unknown;
    attachmentRefV3: string | null;
    metadata: unknown;
    version: number;
    createdAt: Date;
    updatedAt: Date;
  }): ApiSpatialNode {
    return {
      id: node.id,
      orgId: node.orgId,
      projectId: node.projectId,
      parentId: node.parentId,
      nodeType: node.nodeType as SpatialNodeType,
      geometry: node.geometry as Record<string, unknown>,
      attachmentRefV3: node.attachmentRefV3,
      metadata: (node.metadata as Record<string, unknown>) ?? {},
      version: node.version,
      createdAt: node.createdAt.toISOString(),
      updatedAt: node.updatedAt.toISOString(),
    };
  }
}
