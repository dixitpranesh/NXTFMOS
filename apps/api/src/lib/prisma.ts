import { PrismaClient } from '@prisma/client';
import type { Env } from '../config/env.js';

const TENANT_SCOPED_MODELS = new Set<string>(['Project', 'SpatialNode']);

export function createPrismaClient(_env: Env) {
  const prisma = new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });

  return prisma;
}

export type ExtendedPrismaClient = ReturnType<typeof createPrismaClient>;

export { TENANT_SCOPED_MODELS };
