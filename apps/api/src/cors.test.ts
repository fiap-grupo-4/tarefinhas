import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import { buildServer } from './server';
import { createTestContext, testEnv } from './testing/test-application';

let app: FastifyInstance | undefined;

afterEach(async () => {
  await app?.close();
  app = undefined;
});

const WEB = 'https://tarefinhas.example';
const PREVIEW = 'https://preview.example';

async function server() {
  const { application } = createTestContext();
  app = await buildServer({
    env: { ...testEnv(), PUBLIC_WEB_URL: `${WEB}/`, CORS_ORIGINS: ` ${PREVIEW} , ` },
    application,
  });
  return app;
}

const preflight = (origin: string) => ({
  method: 'OPTIONS' as const,
  url: '/families',
  headers: {
    origin,
    'access-control-request-method': 'POST',
    'access-control-request-headers': 'authorization,content-type',
  },
});

describe('calls from the browser', () => {
  it.each([WEB, PREVIEW])('answers the preflight of %s', async (origin) => {
    const response = await (await server()).inject(preflight(origin));
    expect(response.statusCode).toBe(204);
    expect(response.headers['access-control-allow-origin']).toBe(origin);
    expect(response.headers['access-control-allow-methods']).toContain('DELETE');
    const allowed = String(response.headers['access-control-allow-headers']).toLowerCase();
    for (const header of [
      'authorization',
      'content-type',
      'idempotency-key',
      'x-active-child-id',
    ]) {
      expect(allowed).toContain(header);
    }
    expect(response.headers['access-control-allow-credentials']).toBeUndefined();
  });

  it.each(['https://evil.example', `${WEB}.evil.example`, 'null'])(
    'does not open the API to %s',
    async (origin) => {
      const api = await server();
      const asked = await api.inject(preflight(origin));
      const called = await api.inject({ method: 'GET', url: '/health', headers: { origin } });
      expect(asked.headers['access-control-allow-origin']).toBeUndefined();
      expect(called.headers['access-control-allow-origin']).toBeUndefined();
      expect(called.headers.vary).toContain('Origin');
    },
  );

  it('lets the web app read successes and failures', async () => {
    const api = await server();
    const headers = { origin: WEB };
    const healthy = await api.inject({ method: 'GET', url: '/health', headers });
    const missing = await api.inject({ method: 'GET', url: '/nothing-here', headers });
    expect(healthy.headers['access-control-allow-origin']).toBe(WEB);
    expect(missing.statusCode).toBe(404);
    expect(missing.headers['access-control-allow-origin']).toBe(WEB);
  });
});
