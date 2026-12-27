import {
  openOccurrenceStatuses,
  type ConfirmationLevel,
  type Occurrence,
  type Period,
  type Points,
  type Recurrence,
  type Task,
  type TaskAssignment,
} from '@app/domain';
import { sql } from 'kysely';
import type { DbExecutor } from '../../../shared/db';

export interface FamilySchedule {
  id: string;
  timezone: string;
}

export interface JobsRepository {
  listFamilies(): Promise<FamilySchedule[]>;
  activeTasks(familyId: string): Promise<Task[]>;
  assignments(familyId: string): Promise<TaskAssignment[]>;
  archivedChildIds(familyId: string): Promise<string[]>;
  existingOccurrences(
    familyId: string,
    from: string,
    to: string,
  ): Promise<Pick<Occurrence, 'taskId' | 'childId' | 'day'>[]>;
  closeDaysBefore(familyId: string, day: string): Promise<{ hidden: number; notDone: number }>;
}

const openStatuses = [...openOccurrenceStatuses];

export function createJobsRepository(db: DbExecutor): JobsRepository {
  return {
    async listFamilies() {
      return db.selectFrom('family').select(['id', 'timezone']).execute();
    },

    async activeTasks(familyId) {
      const rows = await db
        .selectFrom('task')
        .selectAll()
        .where('familyId', '=', familyId)
        .where('archived', '=', false)
        .execute();
      return rows.map(
        (task) =>
          ({
            id: task.id,
            familyId: task.familyId,
            categoryId: task.categoryId,
            choiceGroupId: task.choiceGroupId ?? undefined,
            supportLevel: task.supportLevel as Task['supportLevel'],
            title: task.title,
            icon: task.icon,
            recurrence: task.recurrence as unknown as Recurrence,
            period: (task.period as Period | null) ?? undefined,
            scheduledTime: task.scheduledTime?.slice(0, 5),
            confirmationLevel: task.confirmationLevel as ConfirmationLevel,
            points: task.points as Points,
            freeOrder: task.freeOrder,
            archived: task.archived,
          }) as Task,
      );
    },

    async assignments(familyId) {
      return db
        .selectFrom('taskAssignment')
        .select(['taskId', 'childId'])
        .where('familyId', '=', familyId)
        .execute();
    },

    async archivedChildIds(familyId) {
      const rows = await db
        .selectFrom('child')
        .select('id')
        .where('familyId', '=', familyId)
        .where('archived', '=', true)
        .execute();
      return rows.map((row) => row.id);
    },

    async existingOccurrences(familyId, from, to) {
      return db
        .selectFrom('occurrence')
        .select(['taskId', 'childId', 'day'])
        .where('familyId', '=', familyId)
        .where('day', '>=', from)
        .where('day', '<=', to)
        .execute();
    },

    async closeDaysBefore(familyId, day) {
      const hiddenByChoice = await db
        .deleteFrom('occurrence as o')
        .using('task as t')
        .whereRef('t.id', '=', 'o.taskId')
        .where('o.familyId', '=', familyId)
        .where('o.day', '<', day)
        .where('o.status', '=', 'PENDING')
        .where('t.choiceGroupId', 'is not', null)
        .where((eb) =>
          eb.or([
            eb.exists(
              eb
                .selectFrom('dailyChoice as dc')
                .select(sql`1`.as('one'))
                .whereRef('dc.choiceGroupId', '=', 't.choiceGroupId')
                .whereRef('dc.childId', '=', 'o.childId')
                .whereRef('dc.day', '=', 'o.day')
                .whereRef('dc.chosenTaskId', '<>', 'o.taskId'),
            ),
            eb.and([
              eb.not(
                eb.exists(
                  eb
                    .selectFrom('dailyChoice as dc')
                    .select(sql`1`.as('one'))
                    .whereRef('dc.choiceGroupId', '=', 't.choiceGroupId')
                    .whereRef('dc.childId', '=', 'o.childId')
                    .whereRef('dc.day', '=', 'o.day'),
                ),
              ),
              eb.exists(
                eb
                  .selectFrom('occurrence as other')
                  .innerJoin('task as ot', 'ot.id', 'other.taskId')
                  .select(sql`1`.as('one'))
                  .whereRef('ot.choiceGroupId', '=', 't.choiceGroupId')
                  .whereRef('other.childId', '=', 'o.childId')
                  .whereRef('other.day', '=', 'o.day')
                  .whereRef('other.taskId', '<', 'o.taskId'),
              ),
            ]),
          ]),
        )
        .executeTakeFirst();

      const notDone = await db
        .updateTable('occurrence')
        .set({ status: 'NOT_DONE', updatedAt: sql`now()` })
        .where('familyId', '=', familyId)
        .where('day', '<', day)
        .where('status', 'in', openStatuses)
        .executeTakeFirst();

      return {
        hidden: Number(hiddenByChoice.numDeletedRows),
        notDone: Number(notDone.numUpdatedRows),
      };
    },
  };
}
