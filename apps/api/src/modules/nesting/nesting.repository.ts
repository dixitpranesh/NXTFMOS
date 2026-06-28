import type { PrismaClient } from '@prisma/client';
import type { ApiOptimizationRun, ApiSheetLayoutItem } from '@fmos/shared-types';

export class NestingRepository {
  constructor(private readonly prisma: PrismaClient) {}

  createRun(data: {
    orgId: string;
    projectId: string;
    algorithm: string;
    kerfMm: number;
    sheetLengthMm: number;
    sheetWidthMm: number;
    createdBy: string;
  }) {
    return this.prisma.optimizationRun.create({ data });
  }

  findById(orgId: string, runId: string) {
    return this.prisma.optimizationRun.findFirst({
      where: { id: runId, orgId },
      include: {
        layoutItems: {
          include: {
            panel: { include: { material: { include: { global: true } } } },
          },
          orderBy: [{ sheetIndex: 'asc' }, { yMm: 'asc' }, { xMm: 'asc' }],
        },
        exportArtifacts: true,
        cncMetadata: true,
      },
    });
  }

  findLatestForProject(orgId: string, projectId: string) {
    return this.prisma.optimizationRun.findFirst({
      where: { orgId, projectId },
      orderBy: { createdAt: 'desc' },
    });
  }

  countThisMonth(orgId: string): Promise<number> {
    const start = new Date();
    start.setDate(1);
    start.setHours(0, 0, 0, 0);
    return this.prisma.optimizationRun.count({
      where: { orgId, createdAt: { gte: start } },
    });
  }

  async claimForProcessing(runId: string): Promise<boolean> {
    const updated = await this.prisma.optimizationRun.updateMany({
      where: { id: runId, status: 'pending' },
      data: { status: 'processing', startedAt: new Date() },
    });
    return updated.count === 1;
  }

  async completeRun(
    runId: string,
    data: {
      wastePct: number;
      placements: Array<{
        orgId: string;
        panelId: string;
        sheetIndex: number;
        xMm: number;
        yMm: number;
        rotated: boolean;
        placedLengthMm: number;
        placedWidthMm: number;
      }>;
    },
  ) {
    await this.prisma.$transaction(async (tx) => {
      await tx.sheetLayoutItem.createMany({
        data: data.placements.map((p) => ({
          orgId: p.orgId,
          optimizationRunId: runId,
          panelId: p.panelId,
          sheetIndex: p.sheetIndex,
          xMm: p.xMm,
          yMm: p.yMm,
          rotated: p.rotated,
          placedLengthMm: p.placedLengthMm,
          placedWidthMm: p.placedWidthMm,
        })),
      });
      await tx.optimizationRun.update({
        where: { id: runId },
        data: {
          status: 'completed',
          wastePct: data.wastePct,
          completedAt: new Date(),
        },
      });
    });
  }

  failRun(runId: string, errorMessage: string) {
    return this.prisma.optimizationRun.update({
      where: { id: runId },
      data: {
        status: 'failed',
        errorMessage,
        completedAt: new Date(),
      },
    });
  }

  toApi(run: {
    id: string;
    orgId: string;
    projectId: string;
    status: string;
    algorithm: string;
    kerfMm: { toNumber(): number };
    sheetLengthMm: { toNumber(): number };
    sheetWidthMm: { toNumber(): number };
    wastePct: { toNumber(): number } | null;
    startedAt: Date | null;
    completedAt: Date | null;
    errorMessage: string | null;
    createdAt: Date;
  }): ApiOptimizationRun {
    return {
      id: run.id,
      orgId: run.orgId,
      projectId: run.projectId,
      status: run.status as ApiOptimizationRun['status'],
      algorithm: run.algorithm as ApiOptimizationRun['algorithm'],
      kerfMm: run.kerfMm.toNumber(),
      sheetLengthMm: run.sheetLengthMm.toNumber(),
      sheetWidthMm: run.sheetWidthMm.toNumber(),
      wastePct: run.wastePct?.toNumber() ?? null,
      startedAt: run.startedAt?.toISOString() ?? null,
      completedAt: run.completedAt?.toISOString() ?? null,
      errorMessage: run.errorMessage,
      createdAt: run.createdAt.toISOString(),
    };
  }

  toLayoutItem(item: {
    id: string;
    sheetIndex: number;
    panelId: string;
    xMm: { toNumber(): number };
    yMm: { toNumber(): number };
    rotated: boolean;
    placedLengthMm: { toNumber(): number };
    placedWidthMm: { toNumber(): number };
    panel: { panelRole: string; lengthMm: { toNumber(): number }; widthMm: { toNumber(): number } };
  }): ApiSheetLayoutItem {
    return {
      id: item.id,
      sheetIndex: item.sheetIndex,
      panelId: item.panelId,
      panelRole: item.panel.panelRole,
      lengthMm: item.placedLengthMm.toNumber(),
      widthMm: item.placedWidthMm.toNumber(),
      xMm: item.xMm.toNumber(),
      yMm: item.yMm.toNumber(),
      rotated: item.rotated,
    };
  }
}
