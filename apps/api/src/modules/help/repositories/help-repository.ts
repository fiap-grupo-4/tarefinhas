import type { HelpRequest, HelpRequestStatus } from '@app/domain';
import { sql } from 'kysely';
import type { DbExecutor } from '../../../shared/db';

export interface HelpRepository {
  hasActiveRequest(occurrenceId: string): Promise<boolean>;
  insert(request: Omit<HelpRequest, 'id'>): Promise<string>;
  find(id: string, options?: { forUpdate?: boolean }): Promise<HelpRequest | undefined>;
  update(id: string, status: HelpRequestStatus, answeredBy: string | undefined): Promise<void>;
}

export function createHelpRepository(db: DbExecutor): HelpRepository {
  return {
    async hasActiveRequest(occurrenceId) {
      const row = await db
        .selectFrom('helpRequest')
        .select('id')
        .where('occurrenceId', '=', occurrenceId)
        .where('status', '<>', 'RESOLVED')
        .executeTakeFirst();
      return row !== undefined;
    },

    async insert(request) {
      const row = await db
        .insertInto('helpRequest')
        .values({
          familyId: request.familyId,
          occurrenceId: request.occurrenceId,
          childId: request.childId,
          status: request.status,
          createdAt: request.createdAt,
        })
        .returning('id')
        .executeTakeFirstOrThrow();
      return row.id;
    },

    async find(id, options) {
      let query = db
        .selectFrom('helpRequest')
        .select(['id', 'occurrenceId', 'childId', 'familyId', 'status', 'answeredBy', 'createdAt'])
        .where('id', '=', id);
      if (options?.forUpdate) query = query.forUpdate();
      const row = await query.executeTakeFirst();
      return row
        ? {
            ...row,
            status: row.status as HelpRequestStatus,
            answeredBy: row.answeredBy ?? undefined,
            createdAt: new Date(row.createdAt),
          }
        : undefined;
    },

    async update(id, status, answeredBy) {
      await db
        .updateTable('helpRequest')
        .set({ status, answeredBy: answeredBy ?? null, updatedAt: sql`now()` })
        .where('id', '=', id)
        .execute();
    },
  };
}

export class InMemoryHelpRepository implements HelpRepository {
  readonly requests = new Map<string, HelpRequest>();
  private sequence = 0;

  async hasActiveRequest(occurrenceId: string) {
    return [...this.requests.values()].some(
      (request) => request.occurrenceId === occurrenceId && request.status !== 'RESOLVED',
    );
  }

  async insert(request: Omit<HelpRequest, 'id'>) {
    this.sequence += 1;
    const id = `help-${this.sequence}`;
    this.requests.set(id, { ...request, id });
    return id;
  }

  async find(id: string) {
    const request = this.requests.get(id);
    return request ? { ...request } : undefined;
  }

  async update(id: string, status: HelpRequestStatus, answeredBy: string | undefined) {
    const request = this.requests.get(id);
    if (request) this.requests.set(id, { ...request, status, answeredBy });
  }
}
