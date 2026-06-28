import { config } from 'dotenv';
import { resolve } from 'node:path';
import { z } from 'zod';

config({ path: resolve(process.cwd(), '../../.env') });
config({ path: resolve(process.cwd(), '.env') });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'staging', 'production', 'test']).default('development'),
  API_PORT: z.coerce.number().default(3001),
  API_HOST: z.string().default('0.0.0.0'),
  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().default('redis://localhost:6379'),
  JWT_PRIVATE_KEY: z.string().min(1),
  JWT_PUBLIC_KEY: z.string().min(1),
  JWT_ACCESS_TTL: z.string().default('15m'),
  JWT_REFRESH_TTL: z.string().default('7d'),
  COOKIE_SECRET: z.string().min(32),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  WEB_URL: z.string().default('http://localhost:5173'),
  STORAGE_PATH: z.string().default('./storage'),
  NESTING_QUEUE_INLINE: z
    .string()
    .optional()
    .transform((v) => v === 'true' || v === '1'),
  LEGACY_LAMINATE_DATA_PATH: z.string().optional(),
  LEGACY_LAMINATE_ASSETS_PATH: z.string().optional(),
  LAMINATE_IMAGE_URL_PREFIX: z.string().default(''),
});

function parseEnv() {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
    throw new Error('Environment validation failed');
  }
  return {
    ...parsed.data,
    JWT_PRIVATE_KEY: parsed.data.JWT_PRIVATE_KEY.replace(/\\n/g, '\n'),
    JWT_PUBLIC_KEY: parsed.data.JWT_PUBLIC_KEY.replace(/\\n/g, '\n'),
    isProduction: parsed.data.NODE_ENV === 'production',
    isDevelopment: parsed.data.NODE_ENV === 'development',
    isTest: parsed.data.NODE_ENV === 'test',
  };
}

export const env = parseEnv();

export type Env = ReturnType<typeof parseEnv>;
