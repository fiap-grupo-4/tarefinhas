import { z } from 'zod';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildServer } from './server';

describe('HTTP contract', () => {
  let app: FastifyInstance;

  beforeEach(async () => {
    app = await buildServer();
    app.post(
      '/test-validation',
      { schema: { body: z.object({ title: z.string().min(1) }) } },
      async () => ({ ok: true }),
    );
    app.get('/test-error', async () => {
      throw new Error('sensitive technical detail');
    });
  });

  afterEach(async () => {
    await app.close();
  });

  it('returns health status', async () => {
    const response = await app.inject({ method: 'GET', url: '/health' });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: 'ok' });
  });

  it('uses the standard shape for unknown routes', async () => {
    const response = await app.inject({ method: 'GET', url: '/missing' });
    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ code: 'NOT_FOUND', message: 'Route not found' });
  });

  it('uses the standard shape for validation failures', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/test-validation',
      payload: { title: '' },
    });
    expect(response.statusCode).toBe(400);
    expect(response.json()).toMatchObject({ code: 'VALIDATION_ERROR' });
    expect(response.json().details).toBeInstanceOf(Array);
  });

  it('hides technical details from unexpected errors', async () => {
    const response = await app.inject({ method: 'GET', url: '/test-error' });
    expect(response.statusCode).toBe(500);
    expect(response.json()).toEqual({
      code: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred',
    });
    expect(response.body).not.toContain('sensitive technical detail');
  });
});
