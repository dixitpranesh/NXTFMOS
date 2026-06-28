import type { PrismaClient } from '@prisma/client';
import type { ExportArtifactType } from '@fmos/shared-constants';
import type { ApiExportDownload, ApiOptimizationExport } from '@fmos/shared-types';
import { DEFAULT_MACHINE_PROFILE } from '@fmos/shared-constants';
import { BusinessRuleError, NotFoundError } from '../../lib/errors.js';
import { StorageService } from '../../lib/storage.service.js';
import { env } from '../../config/env.js';
import { validateBoringPoints } from './boring.validation.js';
import { cutlistToCsv, generateCutlistRows } from './cutlist.generator.js';
import { edgeBandToJson, generateEdgeBandCards } from './edgeband.generator.js';
import { generateGcode } from './gcode.generator.js';

const EXPORT_TTL_MS = 24 * 60 * 60 * 1000;

export class CncExportService {
  private readonly storage: StorageService;

  constructor(private readonly prisma: PrismaClient) {
    this.storage = new StorageService();
  }

  async export(
    orgId: string,
    runId: string,
    type: ExportArtifactType | 'all',
  ): Promise<ApiOptimizationExport> {
    const run = await this.prisma.optimizationRun.findFirst({
      where: { id: runId, orgId },
      include: {
        layoutItems: {
          include: {
            panel: { include: { material: { include: { global: true } } } },
          },
        },
        exportArtifacts: true,
      },
    });

    if (!run) {
      throw new NotFoundError('Optimization run not found');
    }

    if (run.status !== 'completed') {
      throw new BusinessRuleError('Optimization must complete before export');
    }

    const panels = run.layoutItems.map((li) => li.panel);
    const validation = validateBoringPoints(panels);

    await this.prisma.cncMetadata.upsert({
      where: { optimizationRunId: runId },
      create: {
        orgId,
        optimizationRunId: runId,
        machineProfile: DEFAULT_MACHINE_PROFILE,
        validationPassed: validation.passed,
        validationErrors: validation.passed ? undefined : (validation.panels as object),
      },
      update: {
        validationPassed: validation.passed,
        validationErrors: validation.passed ? undefined : (validation.panels as object),
      },
    });

    if (!validation.passed) {
      const failed = validation.panels.filter((p) => !p.passed).map((p) => p.panelRole);
      throw new BusinessRuleError(
        `CNC export blocked: missing boring points on panels: ${failed.join(', ')} (REQ-MFG-004)`,
      );
    }

    const types: ExportArtifactType[] =
      type === 'all' ? ['cutlist', 'edgeband', 'gcode'] : [type];

    const downloads: ApiExportDownload[] = [];

    for (const artifactType of types) {
      const existing = run.exportArtifacts.find((a) => a.artifactType === artifactType);
      if (existing && (!existing.expiresAt || existing.expiresAt > new Date())) {
        downloads.push(this.toDownload(existing));
        continue;
      }

      const artifact = await this.generateArtifact(orgId, runId, run, artifactType);
      downloads.push(this.toDownload(artifact));
    }

    return { downloads };
  }

  async getArtifactFile(orgId: string, artifactId: string) {
    const artifact = await this.prisma.exportArtifact.findFirst({
      where: { id: artifactId, orgId },
    });
    if (!artifact) {
      throw new NotFoundError('Export artifact not found');
    }
    if (artifact.expiresAt && artifact.expiresAt < new Date()) {
      throw new BusinessRuleError('Export download link has expired');
    }
    const buffer = await this.storage.get(artifact.storageKey);
    return { artifact, buffer };
  }

  private async generateArtifact(
    orgId: string,
    runId: string,
    run: {
      layoutItems: Array<{
        sheetIndex: number;
        xMm: { toNumber(): number };
        yMm: { toNumber(): number };
        placedLengthMm: { toNumber(): number };
        placedWidthMm: { toNumber(): number };
        panel: {
          id: string;
          panelRole: string;
          lengthMm: { toNumber(): number };
          widthMm: { toNumber(): number };
          thicknessMm: { toNumber(): number };
          boringPoints: unknown;
          edgeBand: unknown;
          material: { name: string; global: { name: string } | null } | null;
        };
      }>;
    },
    artifactType: ExportArtifactType,
  ) {
    const expiresAt = new Date(Date.now() + EXPORT_TTL_MS);
    let content: string;
    let fileName: string;
    let mimeType: string;

    if (artifactType === 'cutlist') {
      const rows = generateCutlistRows(run.layoutItems);
      content = cutlistToCsv(rows);
      fileName = `cutlist-${runId}.csv`;
      mimeType = 'text/csv';

      await this.prisma.cutlistItem.deleteMany({ where: { optimizationRunId: runId } });
      if (rows.length > 0) {
        await this.prisma.cutlistItem.createMany({
          data: rows.map((r) => ({
            orgId,
            optimizationRunId: runId,
            panelId: r.panelId,
            sheetIndex: r.sheetIndex,
            cutSequence: r.cutSequence,
            panelRole: r.panelRole,
            lengthMm: r.lengthMm,
            widthMm: r.widthMm,
            thicknessMm: r.thicknessMm,
            materialName: r.materialName,
          })),
        });
      }
    } else if (artifactType === 'edgeband') {
      const panels = run.layoutItems.map((li) => li.panel);
      content = edgeBandToJson(generateEdgeBandCards(panels));
      fileName = `edgeband-${runId}.json`;
      mimeType = 'application/json';
    } else {
      content = generateGcode(
        run.layoutItems.map((li) => ({
          panelId: li.panel.id,
          panelRole: li.panel.panelRole,
          sheetIndex: li.sheetIndex,
          xMm: li.xMm.toNumber(),
          yMm: li.yMm.toNumber(),
          lengthMm: li.placedLengthMm.toNumber(),
          widthMm: li.placedWidthMm.toNumber(),
          thicknessMm: li.panel.thicknessMm.toNumber(),
          boringPoints: Array.isArray(li.panel.boringPoints)
            ? (li.panel.boringPoints as Array<{
                x: number;
                y: number;
                diameter: number;
                type: string;
              }>)
            : [],
        })),
      );
      fileName = `program-${runId}.nc`;
      mimeType = 'text/plain';
    }

    const storageKey = `${orgId}/${runId}/${fileName}`;
    await this.storage.put(storageKey, content, mimeType);

    return this.prisma.exportArtifact.create({
      data: {
        orgId,
        optimizationRunId: runId,
        artifactType,
        storageKey,
        fileName,
        mimeType,
        expiresAt,
      },
    });
  }

  private toDownload(artifact: {
    id: string;
    artifactType: string;
    fileName: string;
    expiresAt: Date | null;
  }): ApiExportDownload {
    const baseUrl = `http://${env.API_HOST === '0.0.0.0' ? 'localhost' : env.API_HOST}:${env.API_PORT}`;
    return {
      type: artifact.artifactType as ExportArtifactType,
      url: `${baseUrl}/v1/exports/${artifact.id}/download`,
      expiresAt:
        artifact.expiresAt?.toISOString() ??
        new Date(Date.now() + EXPORT_TTL_MS).toISOString(),
      fileName: artifact.fileName,
    };
  }
}
