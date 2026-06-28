import type { PrismaClient } from '@prisma/client';
import type { FastifyBaseLogger } from 'fastify';
import { runGuillotineNesting } from './guillotine.algorithm.js';
import { NestingRepository } from './nesting.repository.js';
import { optimizationEvents } from './nesting.events.js';
import { emitOptimizationComplete } from '../integrations/integration-events.js';

export interface NestingJobPayload {
  runId: string;
  orgId: string;
  projectId: string;
}

export class NestingProcessor {
  private readonly repo: NestingRepository;

  constructor(
    private readonly prisma: PrismaClient,
    private readonly log: FastifyBaseLogger,
  ) {
    this.repo = new NestingRepository(prisma);
  }

  async process(payload: NestingJobPayload): Promise<void> {
    const claimed = await this.repo.claimForProcessing(payload.runId);
    if (!claimed) {
      this.log.warn({ runId: payload.runId }, 'Optimization run already claimed or missing');
      return;
    }

    try {
      const run = await this.prisma.optimizationRun.findUnique({
        where: { id: payload.runId },
      });
      if (!run) {
        throw new Error('Optimization run not found');
      }

      const panels = await this.prisma.panel.findMany({
        where: { orgId: payload.orgId, module: { projectId: payload.projectId } },
      });

      if (panels.length === 0) {
        throw new Error('No panels found for project');
      }

      const result = runGuillotineNesting(
        panels.map((p) => ({
          id: p.id,
          lengthMm: p.lengthMm.toNumber(),
          widthMm: p.widthMm.toNumber(),
          grainVector: p.grainVector,
        })),
        {
          lengthMm: run.sheetLengthMm.toNumber(),
          widthMm: run.sheetWidthMm.toNumber(),
          kerfMm: run.kerfMm.toNumber(),
        },
      );

      await this.repo.completeRun(payload.runId, {
        wastePct: result.wastePct,
        placements: result.placements.map((p) => ({
          orgId: payload.orgId,
          panelId: p.panelId,
          sheetIndex: p.sheetIndex,
          xMm: p.xMm,
          yMm: p.yMm,
          rotated: p.rotated,
          placedLengthMm: p.placedLengthMm,
          placedWidthMm: p.placedWidthMm,
        })),
      });

      optimizationEvents.emitStatus({
        runId: payload.runId,
        status: 'completed',
        wastePct: result.wastePct,
      });

      void emitOptimizationComplete(
        this.prisma,
        payload.orgId,
        payload.projectId,
        payload.runId,
        result.wastePct,
      );

      this.log.info(
        { runId: payload.runId, wastePct: result.wastePct, sheets: result.sheetCount },
        'Nesting completed',
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Nesting failed';
      await this.repo.failRun(payload.runId, message);
      optimizationEvents.emitStatus({
        runId: payload.runId,
        status: 'failed',
        errorMessage: message,
      });
      this.log.error({ runId: payload.runId, err: error }, 'Nesting failed');
    }
  }
}
