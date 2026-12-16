import type { ApprovalRecord } from '@app/domain';
import type { DbExecutor } from '../../../shared/db';

export interface ApprovalHistoryItem {
  occurrenceId: string;
  childId: string;
  childNickname: string;
  title: string;
  guardianId: string | null;
  guardianName: string | null;
  decision: 'APPROVE' | 'RETURN';
  message: string | null;
  createdAt: string;
}

export interface ApprovalsRepository {
  insert(record: ApprovalRecord & { familyId: string; childId: string }): Promise<void>;
  history(
    familyId: string,
    options: { childId?: string | undefined; limit: number },
  ): Promise<ApprovalHistoryItem[]>;
}

export function createApprovalsRepository(db: DbExecutor): ApprovalsRepository {
  return {
    async insert(record) {
      await db
        .insertInto('approvalLog')
        .values({
          familyId: record.familyId,
          occurrenceId: record.occurrenceId,
          childId: record.childId,
          guardianId: record.guardianId,
          decision: record.decision,
          message: record.message ?? null,
          createdAt: record.createdAt,
        })
        .execute();
    },

    async history(familyId, options) {
      let query = db
        .selectFrom('approvalLog as a')
        .innerJoin('occurrence as o', 'o.id', 'a.occurrenceId')
        .innerJoin('child as c', 'c.id', 'a.childId')
        .leftJoin('guardian as g', 'g.id', 'a.guardianId')
        .select([
          'a.occurrenceId',
          'a.childId',
          'c.nickname as childNickname',
          'o.titleSnapshot as title',
          'a.guardianId',
          'g.displayName as guardianName',
          'a.decision',
          'a.message',
          'a.createdAt',
        ])
        .where('a.familyId', '=', familyId)
        .orderBy('a.createdAt', 'desc')
        .limit(options.limit);
      if (options.childId) query = query.where('a.childId', '=', options.childId);
      const rows = await query.execute();
      return rows.map((row) => ({
        ...row,
        decision: row.decision as 'APPROVE' | 'RETURN',
        createdAt: new Date(row.createdAt).toISOString(),
      }));
    },
  };
}

export class InMemoryApprovalsRepository implements ApprovalsRepository {
  readonly records: (ApprovalRecord & { familyId: string; childId: string })[] = [];

  async insert(record: ApprovalRecord & { familyId: string; childId: string }) {
    this.records.push(record);
  }

  async history(familyId: string, options: { childId?: string | undefined; limit: number }) {
    return this.records
      .filter(
        (record) =>
          record.familyId === familyId && (!options.childId || record.childId === options.childId),
      )
      .slice(-options.limit)
      .reverse()
      .map((record) => ({
        occurrenceId: record.occurrenceId,
        childId: record.childId,
        childNickname: 'child',
        title: 'task',
        guardianId: record.guardianId,
        guardianName: 'guardian',
        decision: record.decision,
        message: record.message ?? null,
        createdAt: record.createdAt.toISOString(),
      }));
  }
}
