import { z } from 'zod';

const optionalString = z
  .string()
  .optional()
  .transform((value) => (value === '' ? undefined : value));

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_HOST: z.string().default('0.0.0.0'),
  API_PORT: z.coerce.number().int().positive().default(3333),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  DATABASE_URL: optionalString,
  SUPABASE_URL: optionalString,
  SUPABASE_SERVICE_ROLE_KEY: optionalString,
  SUPABASE_JWT_SECRET: optionalString,
  JOBS_SECRET: optionalString,
  ENABLE_API_DOCS: z.enum(['true', 'false']).optional(),
  EXPO_ACCESS_TOKEN: optionalString,
  EVIDENCE_BUCKET: z.string().default('evidence'),
  PUBLIC_WEB_URL: z.string().default('http://localhost:3000'),
  CORS_ORIGINS: optionalString,
});

export type Env = z.infer<typeof envSchema>;

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  if (source === process.env) {
    try {
      process.loadEnvFile();
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
  }
  return envSchema.parse(source);
}

export function apiDocsEnabled(env: Pick<Env, 'NODE_ENV' | 'ENABLE_API_DOCS'>): boolean {
  if (env.ENABLE_API_DOCS !== undefined) return env.ENABLE_API_DOCS === 'true';
  return env.NODE_ENV !== 'production';
}
