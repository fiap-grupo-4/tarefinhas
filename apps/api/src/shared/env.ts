import { z } from 'zod';

const optionalString = z
  .string()
  .optional()
  .transform((value) => (value === '' ? undefined : value));

const LOCAL_WEB_URL = 'http://localhost:3000';

/** What keeps a web address from being allowed as a browser origin, if anything does. */
function originProblem(value: string, production: boolean) {
  const url = URL.canParse(value) ? new URL(value) : undefined;
  const schemes = production ? ['https:'] : ['http:', 'https:'];
  if (!url || !schemes.includes(url.protocol)) {
    return production
      ? 'must be an https:// URL in production'
      : 'must be an http:// or https:// URL';
  }
  // A path, a query, a user or a wildcard would be dropped or never matched, in silence.
  if (url.href !== `${url.origin}/` || url.hostname.includes('*')) {
    return 'must be an origin only: no path, query, user or wildcard';
  }
  return undefined;
}

const variables = z.object({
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
  PUBLIC_WEB_URL: optionalString,
  CORS_ORIGINS: optionalString,
});

export const envSchema = variables
  .superRefine((env, context) => {
    const production = env.NODE_ENV === 'production';
    const refuse = (variable: string, message: string) =>
      context.addIssue({ code: 'custom', path: [variable], message: `${variable} ${message}` });

    if (production && !env.PUBLIC_WEB_URL) refuse('PUBLIC_WEB_URL', 'is required in production');
    const listed = [
      ['PUBLIC_WEB_URL', env.PUBLIC_WEB_URL ?? ''],
      ...(env.CORS_ORIGINS ?? '').split(',').map((url) => ['CORS_ORIGINS', url]),
    ] as const;
    for (const [variable, url] of listed) {
      const problem = url?.trim() ? originProblem(url.trim(), production) : undefined;
      // The value is left out: it may carry a password, and this message is logged.
      if (problem) refuse(variable as string, problem);
    }
  })
  .transform((env) => ({ ...env, PUBLIC_WEB_URL: env.PUBLIC_WEB_URL ?? LOCAL_WEB_URL }));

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
