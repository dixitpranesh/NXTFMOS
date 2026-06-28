import type { PrismaClient } from '@prisma/client';
import type { FastifyBaseLogger } from 'fastify';
import type { OptimizeProjectInput } from '@fmos/shared-validation';
import { BusinessRuleError, NotFoundError } from '../../lib/errors.js';
import { CapacityService } from '../billing/capacity.service.js';
import { NestingRepository } from './nesting.repository.js';
import { getNestingQueue } from './nesting.queue.js';
import { optimizationEvents } from './nesting.events.js';

const MANUFACTURING_QUOTE_STATUSES = ['approved', 'sent_to_factory'] as const;

export class NestingService {
  private readonly repo: NestingRepository;
  private readonly capacity: CapacityService;
  private readonly queue;

  constructor(
    private readonly prisma: PrismaClient,
    log: FastifyBaseLogger,
  ) {
    this.repo = new NestingRepository(prisma);
    this.capacity = new CapacityService(prisma);
    this.queue = getNestingQueue(prisma, log);
  }

  async enqueue(
    orgId: string,
    userId: string,
    projectId: string,
    input: OptimizeProjectInput,
  ) {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, orgId, deletedAt: null },
    });
    if (!project) {
      throw new NotFoundError('Project not found');
    }

    if (!project.editLocked) {
      throw new BusinessRuleError(
        'Nesting requires an approved quote with design locked (REQ-NST-007)',
      );
    }

    if (!MANUFACTURING_QUOTE_STATUSES.includes(project.quoteStatus as (typeof MANUFACTURING_QUOTE_STATUSES)[number])) {
      throw new BusinessRuleError(
        'Nesting requires quote status approved or sent_to_factory (REQ-NST-007)',
      );
    }

    const panelCount = await this.prisma.panel.count({
      where: { orgId, module: { projectId } },
    });
    if (panelCount === 0) {
      throw new BusinessRuleError('Generate panels before running optimization');
    }

    const optimizationsThisMonth = await this.repo.countThisMonth(orgId);
    await this.capacity.checkLimit(orgId, 'optimizations', optimizationsThisMonth);

    const run = await this.repo.createRun({
      orgId,
      projectId,
      algorithm: input.algorithm,
      kerfMm: input.kerfMm,
      sheetLengthMm: input.sheetLengthMm,
      sheetWidthMm: input.sheetWidthMm,
      createdBy: userId,
    });

    await this.queue.enqueue({ runId: run.id, orgId, projectId });

    optimizationEvents.emitStatus({ runId: run.id, status: 'pending' });

    return {
      optimizationRunId: run.id,
      status: 'pending' as const,
      run: this.repo.toApi(run),
    };
  }

  async getStatus(orgId: string, runId: string) {
    const run = await this.repo.findById(orgId, runId);
    if (!run) {
      throw new NotFoundError('Optimization run not found');
    }
    return {
      status: run.status,
      wastePct: run.wastePct?.toNumber() ?? null,
      errorMessage: run.errorMessage,
      startedAt: run.startedAt?.toISOString() ?? null,
      completedAt: run.completedAt?.toISOString() ?? null,
      run: this.repo.toApi(run),
    };
  }

  async getLayout(orgId: string, runId: string) {
    const run = await this.repo.findById(orgId, runId);
    if (!run) {
      throw new NotFoundError('Optimization run not found');
    }

    if (run.status !== 'completed') {
      throw new BusinessRuleError('Layout available only for completed runs');
    }

    const sheetMap = new Map<number, typeof run.layoutItems>();
    for (const item of run.layoutItems) {
      const list = sheetMap.get(item.sheetIndex) ?? [];
      list.push(item);
      sheetMap.set(item.sheetIndex, list);
    }

    const sheets = [...sheetMap.entries()]
      .sort(([a], [b]) => a - b)
      .map(([index, items]) => ({
        index,
        lengthMm: run.sheetLengthMm.toNumber(),
        widthMm: run.sheetWidthMm.toNumber(),
        items: items.map((item) => this.repo.toLayoutItem(item)),
      }));

    return { run: this.repo.toApi(run), sheets };
  }

  async getLatest(orgId: string, projectId: string) {
    const run = await this.repo.findLatestForProject(orgId, projectId);
    if (!run) {
      return { run: null };
    }
    return { run: this.repo.toApi(run) };
  }
}
