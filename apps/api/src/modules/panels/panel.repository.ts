import type { PrismaClient, Prisma } from '@prisma/client';
import type { ApiPanel } from '@fmos/shared-types';
import type { GeneratedPanelDraft } from './layout-engine.service.js';
import { computeBoringPoints } from './boring-points.service.js';

export class PanelRepository {
  constructor(private readonly prisma: PrismaClient) {}

  findByModule(orgId: string, moduleId: string) {
    return this.prisma.panel.findMany({
      where: { orgId, moduleId },
      orderBy: { panelRole: 'asc' },
      include: { material: { include: { global: true } } },
    });
  }

  findByProject(orgId: string, projectId: string) {
    return this.prisma.panel.findMany({
      where: {
        orgId,
        module: { projectId },
      },
      include: { material: { include: { global: true } } },
    });
  }

  async replaceForModule(
    orgId: string,
    moduleId: string,
    drafts: Array<GeneratedPanelDraft & { materialId: string | null }>,
  ) {
    await this.prisma.panel.deleteMany({ where: { orgId, moduleId } });

    if (drafts.length === 0) {
      return [];
    }

    await this.prisma.$transaction(
      drafts.map((d) =>
        this.prisma.panel.create({
          data: {
            orgId,
            moduleId,
            panelRole: d.panelRole,
            lengthMm: d.lengthMm,
            widthMm: d.widthMm,
            thicknessMm: d.thicknessMm,
            grainVector: d.grainVector,
            materialId: d.materialId,
            edgeBand: d.edgeBand,
            boringPoints: computeBoringPoints(d) as unknown as Prisma.InputJsonValue,
          },
        }),
      ),
    );

    return this.findByModule(orgId, moduleId);
  }

  toApi(panel: {
    id: string;
    orgId: string;
    moduleId: string;
    panelRole: string;
    lengthMm: { toNumber(): number };
    widthMm: { toNumber(): number };
    thicknessMm: { toNumber(): number };
    grainVector: string | null;
    materialId: string | null;
    edgeBand: unknown;
    boringPoints: unknown;
    createdAt: Date;
    updatedAt: Date;
  }): ApiPanel {
    return {
      id: panel.id,
      orgId: panel.orgId,
      moduleId: panel.moduleId,
      panelRole: panel.panelRole as ApiPanel['panelRole'],
      lengthMm: panel.lengthMm.toNumber(),
      widthMm: panel.widthMm.toNumber(),
      thicknessMm: panel.thicknessMm.toNumber(),
      grainVector: panel.grainVector,
      materialId: panel.materialId,
      edgeBand: (panel.edgeBand as Record<string, boolean>) ?? {},
      boringPoints: (panel.boringPoints as unknown[]) ?? [],
      createdAt: panel.createdAt.toISOString(),
      updatedAt: panel.updatedAt.toISOString(),
    };
  }
}
