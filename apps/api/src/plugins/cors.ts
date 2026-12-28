import type { FastifyInstance } from 'fastify';
import { ACTIVE_CHILD_HEADER } from '../shared/actor';
import type { Env } from '../shared/env';

const ALLOWED_METHODS = 'GET, POST, PUT, PATCH, DELETE';
const ALLOWED_HEADERS = ['Authorization', 'Content-Type', 'Idempotency-Key', ACTIVE_CHILD_HEADER];

function allowedOrigins(env: Pick<Env, 'PUBLIC_WEB_URL' | 'CORS_ORIGINS'>): Set<string> {
  return new Set(
    [env.PUBLIC_WEB_URL, ...(env.CORS_ORIGINS ?? '').split(',')]
      .map((url) => url.trim())
      .filter(Boolean)
      .map((url) => new URL(url).origin),
  );
}

/**
 * Only the listed web origins may read the API from a browser. The session travels in the
 * Authorization header, so credentials (cookies) stay disallowed.
 */
export function registerCors(
  app: FastifyInstance,
  env: Pick<Env, 'PUBLIC_WEB_URL' | 'CORS_ORIGINS'>,
) {
  const origins = allowedOrigins(env);

  app.addHook('onRequest', async (request, reply) => {
    reply.header('Vary', 'Origin');
    const { origin } = request.headers;
    if (!origin || !origins.has(origin)) return;
    reply.header('Access-Control-Allow-Origin', origin);
    if (request.method !== 'OPTIONS' || !request.headers['access-control-request-method']) return;
    return reply
      .header('Access-Control-Allow-Methods', ALLOWED_METHODS)
      .header('Access-Control-Allow-Headers', ALLOWED_HEADERS.join(', '))
      .header('Access-Control-Max-Age', '600')
      .status(204)
      .send();
  });
}
