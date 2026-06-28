import { Queue, Worker } from 'bullmq';
import type { FastifyBaseLogger } from 'fastify';
import type { PrismaClient } from '@prisma/client';
import { env } from '../../config/env.js';
import { NestingProcessor, type NestingJobPayload } from './nesting.processor.js';

const QUEUE_NAME = 'nesting-optimization';

export class NestingQueue {
  private queue: Queue<NestingJobPayload> | null = null;
  private worker: Worker<NestingJobPayload> | null = null;
  private readonly processor: NestingProcessor;
  private readonly inline: boolean;

  constructor(
    prisma: PrismaClient,
    log: FastifyBaseLogger,
  ) {
    this.processor = new NestingProcessor(prisma, log);
    this.inline = env.isTest || env.NESTING_QUEUE_INLINE === true;
  }

  async start(): Promise<void> {
    if (this.inline) {
      return;
    }

    const connection = { url: env.REDIS_URL };

    this.queue = new Queue<NestingJobPayload>(QUEUE_NAME, { connection });
    this.worker = new Worker<NestingJobPayload>(
      QUEUE_NAME,
      async (job) => {
        await this.processor.process(job.data);
      },
      { connection, concurrency: 2 },
    );
  }

  async enqueue(payload: NestingJobPayload): Promise<void> {
    if (this.inline) {
      await this.processor.process(payload);
      return;
    }

    if (!this.queue) {
      await this.start();
    }
    await this.queue!.add('nesting_optimization', payload, {
      removeOnComplete: 100,
      removeOnFail: 50,
    });
  }

  async close(): Promise<void> {
    await this.worker?.close();
    await this.queue?.close();
  }
}

let nestingQueueSingleton: NestingQueue | null = null;

export function getNestingQueue(prisma: PrismaClient, log: FastifyBaseLogger): NestingQueue {
  if (!nestingQueueSingleton) {
    nestingQueueSingleton = new NestingQueue(prisma, log);
  }
  return nestingQueueSingleton;
}

export async function closeNestingQueue(): Promise<void> {
  await nestingQueueSingleton?.close();
  nestingQueueSingleton = null;
}
