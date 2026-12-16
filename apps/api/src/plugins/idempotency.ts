import type { FastifyInstance, FastifyRequest } from 'fastify';
import { sha256 } from '../shared/crypto';
import { ApiError } from '../shared/http-error';

export const IDEMPOTENCY_HEADER = 'idempotency-key';

export interface IdempotencyRecord {
  requestHash: string;
  statusCode?: number | undefined;
  responseBody?: unknown;
}

export interface IdempotencyStore {
  find(actorId: string, key: string): Promise<IdempotencyRecord | undefined>;
  start(
    actorId: string,
    key: string,
    entry: { method: string; route: string; requestHash: string },
  ): Promise<boolean>;
  complete(actorId: string, key: string, statusCode: number, responseBody: unknown): Promise<void>;
  release(actorId: string, key: string): Promise<void>;
}

declare module 'fastify' {
  interface FastifyRequest {
    idempotency?: { actorId: string; key: string };
  }
}

function requestHash(request: FastifyRequest): string {
  return sha256(JSON.stringify([request.method, request.url, request.body ?? null]));
}

function parsePayload(payload: unknown): unknown {
  if (typeof payload !== 'string') return payload;
  try {
    return JSON.parse(payload);
  } catch {
    return payload;
  }
}

export function registerIdempotency(app: FastifyInstance, store: IdempotencyStore): void {
  app.decorateRequest('idempotency', undefined);

  app.addHook('preHandler', async (request, reply) => {
    const key = request.headers[IDEMPOTENCY_HEADER];
    if (typeof key !== 'string' || request.method === 'GET' || !request.actor) return;
    if (key.length < 8 || key.length > 128) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Idempotency-Key must have 8 to 128 characters');
    }

    const actorId = request.actor.userId;
    const hash = requestHash(request);
    const started = await store.start(actorId, key, {
      method: request.method,
      route: request.routeOptions.url ?? request.url,
      requestHash: hash,
    });
    if (started) {
      request.idempotency = { actorId, key };
      return;
    }

    const existing = await store.find(actorId, key);
    if (!existing || existing.requestHash !== hash || existing.statusCode === undefined) {
      throw new ApiError(
        409,
        'IDEMPOTENCY_CONFLICT',
        'This Idempotency-Key was used for another request',
      );
    }
    reply.header('idempotent-replay', 'true');
    return reply.status(existing.statusCode).send(existing.responseBody);
  });

  app.addHook('onSend', async (request, reply, payload) => {
    if (!request.idempotency) return payload;
    const { actorId, key } = request.idempotency;
    if (reply.statusCode >= 500) await store.release(actorId, key);
    else await store.complete(actorId, key, reply.statusCode, parsePayload(payload));
    return payload;
  });
}

export class InMemoryIdempotencyStore implements IdempotencyStore {
  private readonly records = new Map<string, IdempotencyRecord>();

  async find(actorId: string, key: string) {
    return this.records.get(`${actorId}:${key}`);
  }

  async start(actorId: string, key: string, entry: { requestHash: string }) {
    const id = `${actorId}:${key}`;
    if (this.records.has(id)) return false;
    this.records.set(id, { requestHash: entry.requestHash });
    return true;
  }

  async complete(actorId: string, key: string, statusCode: number, responseBody: unknown) {
    const id = `${actorId}:${key}`;
    const record = this.records.get(id);
    if (record) this.records.set(id, { ...record, statusCode, responseBody });
  }

  async release(actorId: string, key: string) {
    this.records.delete(`${actorId}:${key}`);
  }
}
