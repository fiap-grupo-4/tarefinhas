import { sql } from 'kysely';
import type { IdempotencyStore } from '../plugins/idempotency';
import type { Database } from './db';

export function createKyselyIdempotencyStore(db: Database): IdempotencyStore {
  return {
    async find(actorId, key) {
      const row = await db
        .selectFrom('idempotencyKey')
        .select(['requestHash', 'statusCode', 'responseBody'])
        .where('actorId', '=', actorId)
        .where('key', '=', key)
        .executeTakeFirst();
      return row
        ? {
            requestHash: row.requestHash,
            statusCode: row.statusCode ?? undefined,
            responseBody: row.responseBody,
          }
        : undefined;
    },

    async start(actorId, key, entry) {
      await db
        .deleteFrom('idempotencyKey')
        .where('createdAt', '<', sql<Date>`now() - interval '1 day'`)
        .where('actorId', '=', actorId)
        .execute();
      const rows = await db
        .insertInto('idempotencyKey')
        .values({ actorId, key, ...entry })
        .onConflict((oc) => oc.columns(['actorId', 'key']).doNothing())
        .returning('key')
        .execute();
      return rows.length > 0;
    },

    async complete(actorId, key, statusCode, responseBody) {
      await db
        .updateTable('idempotencyKey')
        .set({ statusCode, responseBody: JSON.stringify(responseBody ?? null) })
        .where('actorId', '=', actorId)
        .where('key', '=', key)
        .execute();
    },

    async release(actorId, key) {
      await db
        .deleteFrom('idempotencyKey')
        .where('actorId', '=', actorId)
        .where('key', '=', key)
        .execute();
    },
  };
}
