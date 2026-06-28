import { createHash } from 'node:crypto';
import type { PrismaClient } from '@prisma/client';
import type { ApiBom, BomLineItem, BomCompareResult } from '@fmos/shared-types';
import type { BomCompareInput } from '@fmos/shared-validation';
import {
  DEFAULT_GST_RATE_PERCENT,
  DEFAULT_MARGIN_MULTIPLIER,
  DEFAULT_SHEET_LENGTH_MM,
  DEFAULT_SHEET_WIDTH_MM,
  SQ_MM_PER_SQ_FT,
} from '@fmos/shared-constants';
import { NotFoundError } from '../../lib/errors.js';
import { ProjectRepository } from '../projects/project.repository.js';
import { PanelRepository } from '../panels/panel.repository.js';

function panelAreaSqFt(lengthMm: number, widthMm: number): number {
  return (lengthMm * widthMm) / SQ_MM_PER_SQ_FT;
}

function edgeBandLengthMm(edgeBand: Record<string, boolean>, lengthMm: number, widthMm: number): number {
  let total = 0;
  if (edgeBand.front) total += lengthMm;
  if (edgeBand.back) total += lengthMm;
  if (edgeBand.left) total += widthMm;
  if (edgeBand.right) total += widthMm;
  if (edgeBand.top) total += lengthMm;
  if (edgeBand.bottom) total += lengthMm;
  return total;
}

export function computeLineCost(quantity: number, baseRate: number, marginMultiplier: number): number {
  return Math.round(quantity * baseRate * (1 + marginMultiplier) * 100) / 100;
}

export function hashBomLineItems(items: Array<{ referenceId: string; lineCost: number }>): string {
  const payload = items
    .map((i) => `${i.referenceId}:${i.lineCost.toFixed(2)}`)
    .sort()
    .join('|');
  return createHash('sha256').update(payload).digest('hex');
}

export class BomService {
  private readonly projects: ProjectRepository;
  private readonly panels: PanelRepository;

  constructor(private readonly prisma: PrismaClient) {
    this.projects = new ProjectRepository(prisma);
    this.panels = new PanelRepository(prisma);
  }

  async generate(orgId: string, projectId: string): Promise<ApiBom> {
    const project = await this.projects.findById(orgId, projectId);
    if (!project) {
      throw new NotFoundError('Project not found');
    }

    const matrix = await this.prisma.billingMatrix.findFirst({
      where: { OR: [{ orgId }, { orgId: null }] },
      orderBy: { orgId: 'desc' },
    });

    const marginMultiplier = matrix?.marginMultiplier.toNumber() ?? DEFAULT_MARGIN_MULTIPLIER;
    const gstRatePercent = matrix?.gstRatePercent.toNumber() ?? DEFAULT_GST_RATE_PERCENT;
    const edgeBandRatePerMm = 0.05;

    const panelRows = await this.panels.findByProject(orgId, projectId);
    const lineItems: BomLineItem[] = [];

    for (const panel of panelRows) {
      const length = panel.lengthMm.toNumber();
      const width = panel.widthMm.toNumber();
      const areaSqFt = panelAreaSqFt(length, width);
      const baseRate =
        panel.material?.overrideRate?.toNumber() ??
        panel.material?.global?.baseRate.toNumber() ??
        0;

      lineItems.push({
        itemType: 'panel',
        referenceId: panel.id,
        description: `${panel.panelRole} panel (${length}×${width} mm)`,
        quantity: areaSqFt,
        baseRate,
        marginMultiplier,
        lineCost: computeLineCost(areaSqFt, baseRate, marginMultiplier),
      });

      const edgeBand = (panel.edgeBand as Record<string, boolean>) ?? {};
      const edgeLen = edgeBandLengthMm(edgeBand, length, width);
      if (edgeLen > 0) {
        lineItems.push({
          itemType: 'edge_band',
          referenceId: `${panel.id}-edge`,
          description: `Edge band — ${panel.panelRole}`,
          quantity: edgeLen,
          baseRate: edgeBandRatePerMm,
          marginMultiplier,
          lineCost: computeLineCost(edgeLen, edgeBandRatePerMm, marginMultiplier),
        });
      }
    }

    const taxableValue = Math.round(lineItems.reduce((s, i) => s + i.lineCost, 0) * 100) / 100;
    const halfGst = (taxableValue * (gstRatePercent / 100)) / 2;
    const cgst = Math.round(halfGst * 100) / 100;
    const sgst = Math.round(halfGst * 100) / 100;

    const totalPanelArea = panelRows.reduce(
      (s, p) => s + p.lengthMm.toNumber() * p.widthMm.toNumber(),
      0,
    );
    const sheetArea = DEFAULT_SHEET_LENGTH_MM * DEFAULT_SHEET_WIDTH_MM;
    const sheetCount = panelRows.length > 0 ? Math.ceil(totalPanelArea / sheetArea) : 0;
    const totalSheetArea = sheetCount * sheetArea;
    const wastePct =
      totalSheetArea > 0
        ? Math.round((1 - totalPanelArea / totalSheetArea) * 10000) / 100
        : null;

    return {
      lineItems,
      taxableValue,
      cgst,
      sgst,
      wastePct,
      gstRatePercent,
    };
  }

  async comparePreview(
    orgId: string,
    userId: string,
    projectId: string,
    input: BomCompareInput,
  ): Promise<BomCompareResult> {
    const serverBom = await this.generate(orgId, projectId);
    const serverHash = hashBomLineItems(
      serverBom.lineItems.map((i) => ({ referenceId: i.referenceId, lineCost: i.lineCost })),
    );
    const hasDiscrepancy = serverHash !== input.previewHash;

    await this.prisma.bomAuditLog.create({
      data: {
        orgId,
        projectId,
        previewHash: input.previewHash,
        serverHash,
        hasDiscrepancy,
        createdBy: userId,
        details: hasDiscrepancy
          ? (JSON.parse(
              JSON.stringify({
                previewLineItems: input.previewLineItems,
                serverLineItems: serverBom.lineItems,
              }),
            ) as object)
          : undefined,
      },
    });

    return { serverHash, hasDiscrepancy, logged: true };
  }
}
