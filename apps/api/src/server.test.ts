import { domainErrorCodes } from '@app/domain';
import { t, type MessageKey } from '@app/i18n';
import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { buildServer } from './server';
import { httpStatusForDomainError } from './shared/domain-error-mapper';
import {
  auth,
  createTestContext,
  createTestServer,
  ids,
  seedOccurrence,
  testEnv,
} from './testing/test-application';

let app: FastifyInstance | undefined;

afterEach(async () => {
  await app?.close();
  app = undefined;
});

describe('HTTP contract', () => {
  it('returns health status without authentication', async () => {
    ({ app } = await createTestServer());
    const response = await app.inject({ method: 'GET', url: '/health' });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: 'ok' });
  });

  it('uses the uniform validation error shape', async () => {
    ({ app } = await createTestServer());
    const response = await app.inject({
      method: 'POST',
      url: '/approvals',
      headers: auth.guardianA,
      payload: {},
    });
    expect(response.statusCode).toBe(400);
    expect(response.json()).toMatchObject({ code: 'VALIDATION_ERROR', details: expect.any(Array) });
  });

  it('hides technical details from unexpected errors', async () => {
    const context = createTestContext();
    app = await buildServer({ env: context.env, application: context.application });
    app.post('/test-error', { schema: { body: z.object({ title: z.string() }) } }, async () => {
      throw new Error('sensitive technical detail');
    });
    const response = await app.inject({
      method: 'POST',
      url: '/test-error',
      payload: { title: 'x' },
    });
    expect(response.statusCode).toBe(500);
    expect(response.body).not.toContain('sensitive technical detail');
    expect(response.json()).toEqual({
      code: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred',
    });
  });

  it('returns not found in the same format', async () => {
    ({ app } = await createTestServer());
    const response = await app.inject({ method: 'GET', url: '/missing' });
    expect(response.json()).toEqual({ code: 'NOT_FOUND', message: 'Route not found' });
  });
});

describe('Authentication and roles (B-03)', () => {
  it('rejects commands without a token', async () => {
    ({ app } = await createTestServer());
    seedOccurrence(createTestContext());
    const response = await app.inject({
      method: 'POST',
      url: `/occurrences/${ids.occurrence}/start`,
    });
    expect(response.statusCode).toBe(401);
    expect(response.json().code).toBe('UNAUTHORIZED');
  });

  it('rejects invalid tokens', async () => {
    ({ app } = await createTestServer());
    const response = await app.inject({
      method: 'GET',
      url: '/invites',
      headers: { authorization: 'Bearer forged' },
    });
    expect(response.statusCode).toBe(401);
  });

  it('rejects the wrong role', async () => {
    ({ app } = await createTestServer());
    const response = await app.inject({ method: 'GET', url: '/invites', headers: auth.deviceA });
    expect(response.statusCode).toBe(403);
    expect(response.json().code).toBe('FORBIDDEN');
  });

  it('rejects an active child of another family', async () => {
    ({ app } = await createTestServer());
    const response = await app.inject({
      method: 'POST',
      url: `/occurrences/${ids.occurrence}/start`,
      headers: { ...auth.guardianA, 'x-active-child-id': ids.childB },
    });
    expect(response.statusCode).toBe(403);
  });

  it('accepts child mode on the guardian device', async () => {
    const context = createTestContext();
    seedOccurrence(context);
    ({ app } = await createTestServer(context));
    const response = await app.inject({
      method: 'POST',
      url: `/occurrences/${ids.occurrence}/start`,
      headers: auth.childModeA,
    });
    expect(response.statusCode).toBe(200);
    expect(response.json().status).toBe('IN_PROGRESS');
  });
});

describe('Idempotency (B-03)', () => {
  it('replays the stored response for a repeated key', async () => {
    const context = createTestContext();
    seedOccurrence(context, { status: 'SUBMITTED' });
    ({ app } = await createTestServer(context));
    const request = {
      method: 'POST' as const,
      url: '/approvals',
      headers: { ...auth.guardianA, 'idempotency-key': 'approve-occurrence-1' },
      payload: { occurrenceId: ids.occurrence, decision: 'APPROVE' },
    };
    const first = await app.inject(request);
    const second = await app.inject(request);
    expect(first.statusCode).toBe(200);
    expect(second.statusCode).toBe(200);
    expect(second.headers['idempotent-replay']).toBe('true');
    expect(second.json()).toEqual(first.json());
    expect(context.repositories.gamification.ledger).toHaveLength(1);
  });

  it('rejects the same key with a different body', async () => {
    const context = createTestContext();
    seedOccurrence(context, { status: 'SUBMITTED' });
    ({ app } = await createTestServer(context));
    const headers = { ...auth.guardianA, 'idempotency-key': 'approve-occurrence-2' };
    await app.inject({
      method: 'POST',
      url: '/approvals',
      headers,
      payload: { occurrenceId: ids.occurrence, decision: 'APPROVE' },
    });
    const conflict = await app.inject({
      method: 'POST',
      url: '/approvals',
      headers,
      payload: { occurrenceId: ids.occurrence, decision: 'RETURN', message: 'Oi' },
    });
    expect(conflict.statusCode).toBe(409);
    expect(conflict.json().code).toBe('IDEMPOTENCY_CONFLICT');
  });
});

describe('Scheduler secret', () => {
  it('requires the jobs secret', async () => {
    ({ app } = await createTestServer());
    const denied = await app.inject({ method: 'POST', url: '/jobs/close-day' });
    expect(denied.statusCode).toBe(401);
    const allowed = await app.inject({
      method: 'POST',
      url: '/jobs/close-day',
      headers: { 'x-jobs-secret': 'jobs-secret-for-tests' },
    });
    expect(allowed.statusCode).toBe(200);
  });
});

describe('API documentation', () => {
  it('serves Swagger UI and the OpenAPI document outside production', async () => {
    ({ app } = await createTestServer());
    const document = await app.inject({ method: 'GET', url: '/docs/json' });
    expect(document.statusCode).toBe(200);
    const spec = document.json();
    expect(spec.paths['/approvals'].post.tags).toEqual(['confirmation']);
    expect(spec.components.securitySchemes.bearerAuth).toMatchObject({
      type: 'http',
      scheme: 'bearer',
    });
  });

  it('hides the documentation in production unless enabled', async () => {
    const context = createTestContext();
    app = await buildServer({
      env: testEnv({ NODE_ENV: 'production', PUBLIC_WEB_URL: 'https://app.example' }),
      application: context.application,
    });
    expect((await app.inject({ method: 'GET', url: '/docs/json' })).statusCode).toBe(404);
    await app.close();
    app = await buildServer({
      env: testEnv({
        NODE_ENV: 'production',
        PUBLIC_WEB_URL: 'https://app.example',
        ENABLE_API_DOCS: 'true',
      }),
      application: context.application,
    });
    expect((await app.inject({ method: 'GET', url: '/docs/json' })).statusCode).toBe(200);
  });
});

describe('Error catalog', () => {
  it.each(domainErrorCodes)('maps %s to an HTTP status and a friendly text', (code) => {
    expect(httpStatusForDomainError(code)).toBeGreaterThanOrEqual(400);
    const key = `errors.${code}` as MessageKey;
    expect(t(key)).not.toBe(key);
  });
});
