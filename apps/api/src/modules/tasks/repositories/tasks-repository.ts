import type {
  ChoiceGroup,
  ConfirmationLevel,
  DailyChoice,
  Occurrence,
  OccurrenceStatus,
  Period,
  PlannedOccurrence,
  Points,
  Recurrence,
  Task,
} from '@app/domain';
import { sql } from 'kysely';
import type { DbExecutor } from '../../../shared/db';

export interface OccurrenceRecord {
  id: string;
  familyId: string;
  childId: string;
  taskId: string;
  day: string;
  status: OccurrenceStatus;
  currentStep: number;
  position: number;
  evidencePath?: string | undefined;
  pointsSnapshot: number;
  titleSnapshot: string;
  helpRequested: boolean;
  confirmationLevel: ConfirmationLevel;
  stepCount: number;
  skillId: string;
  period: Period;
  freeOrder: boolean;
}

export interface OccurrencePatch {
  status?: OccurrenceStatus;
  currentStep?: number;
  position?: number;
  evidencePath?: string;
  helpRequested?: boolean;
  submittedAt?: Date;
  decidedAt?: Date;
}

export interface TaskAggregate {
  task: Task;
  childIds: string[];
  archivedChildIds: string[];
}

export interface TasksRepository {
  familyTimezone(familyId: string): Promise<string | undefined>;
  findOccurrence(
    id: string,
    options?: { forUpdate?: boolean },
  ): Promise<OccurrenceRecord | undefined>;
  findOccurrenceByTask(
    taskId: string,
    childId: string,
    day: string,
  ): Promise<OccurrenceRecord | undefined>;
  listChildDayOccurrences(childId: string, day: string): Promise<OccurrenceRecord[]>;
  updateOccurrence(id: string, patch: OccurrencePatch): Promise<void>;
  findTask(
    taskId: string,
    options?: { familyId?: string; forNoKeyUpdate?: boolean },
  ): Promise<TaskAggregate | undefined>;
  listTaskOccurrences(taskId: string, fromDay: string): Promise<Occurrence[]>;
  insertOccurrences(familyId: string, occurrences: PlannedOccurrence[]): Promise<number>;
  updateOccurrenceSnapshots(
    occurrences: Pick<Occurrence, 'id' | 'titleSnapshot' | 'pointsSnapshot'>[],
  ): Promise<void>;
  /** Removes the pending occurrences that no open help request holds; returns the ids removed. */
  deleteOccurrences(ids: string[]): Promise<string[]>;
  findChoiceGroup(id: string): Promise<ChoiceGroup | undefined>;
  findDailyChoice(groupId: string, childId: string, day: string): Promise<DailyChoice | undefined>;
  saveDailyChoice(choice: DailyChoice & { familyId: string }): Promise<void>;
}

const derivedPeriod = sql<Period>`coalesce(t.period, case when t.scheduled_time < time '12:00' then 'MORNING' when t.scheduled_time < time '18:00' then 'AFTERNOON' else 'NIGHT' end)`;

function occurrenceQuery(db: DbExecutor) {
  return db
    .selectFrom('occurrence as o')
    .innerJoin('task as t', 't.id', 'o.taskId')
    .innerJoin('category as c', 'c.id', 't.categoryId')
    .select([
      'o.id',
      'o.familyId',
      'o.childId',
      'o.taskId',
      'o.day',
      'o.status',
      'o.currentStep',
      'o.position',
      'o.evidencePath',
      'o.pointsSnapshot',
      'o.titleSnapshot',
      'o.helpRequested',
      't.confirmationLevel',
      't.freeOrder',
      'c.skillId',
      derivedPeriod.as('period'),
      sql<number>`(select count(*)::integer from task_step s where s.task_id = t.id)`.as(
        'stepCount',
      ),
    ]);
}

type OccurrenceRow = Awaited<
  ReturnType<ReturnType<typeof occurrenceQuery>['executeTakeFirstOrThrow']>
>;

function toRecord(row: OccurrenceRow): OccurrenceRecord {
  return {
    ...row,
    status: row.status as OccurrenceStatus,
    confirmationLevel: row.confirmationLevel as ConfirmationLevel,
    evidencePath: row.evidencePath ?? undefined,
  };
}

function toTime(value: string | null): string | undefined {
  return value ? value.slice(0, 5) : undefined;
}

export function createTasksRepository(db: DbExecutor): TasksRepository {
  return {
    async familyTimezone(familyId) {
      const row = await db
        .selectFrom('family')
        .select('timezone')
        .where('id', '=', familyId)
        .executeTakeFirst();
      return row?.timezone;
    },

    async findOccurrence(id, options) {
      let query = occurrenceQuery(db).where('o.id', '=', id);
      // Only the occurrence row: the task and category joined here are not locked by a child action.
      if (options?.forUpdate) query = query.forUpdate('o');
      const row = await query.executeTakeFirst();
      return row ? toRecord(row) : undefined;
    },

    async findOccurrenceByTask(taskId, childId, day) {
      const row = await occurrenceQuery(db)
        .where('o.taskId', '=', taskId)
        .where('o.childId', '=', childId)
        .where('o.day', '=', day)
        .executeTakeFirst();
      return row ? toRecord(row) : undefined;
    },

    async listChildDayOccurrences(childId, day) {
      const rows = await occurrenceQuery(db)
        .where('o.childId', '=', childId)
        .where('o.day', '=', day)
        .execute();
      return rows.map(toRecord);
    },

    async updateOccurrence(id, patch) {
      await db
        .updateTable('occurrence')
        .set({ ...patch, updatedAt: sql`now()` })
        .where('id', '=', id)
        .execute();
    },

    async findTask(taskId, options) {
      let query = db.selectFrom('task').selectAll().where('id', '=', taskId);
      if (options?.familyId) query = query.where('familyId', '=', options.familyId);
      // FOR NO KEY UPDATE conflicts with save_task and archive (their updates), so they still wait
      // for a sync, but it does not conflict with the foreign-key checks of occurrence inserts.
      if (options?.forNoKeyUpdate) query = query.forNoKeyUpdate();
      const task = await query.executeTakeFirst();
      if (!task) return undefined;
      const [steps, assignments] = await Promise.all([
        db
          .selectFrom('taskStep')
          .selectAll()
          .where('taskId', '=', taskId)
          .orderBy('position')
          .execute(),
        db
          .selectFrom('taskAssignment as a')
          .innerJoin('child as c', 'c.id', 'a.childId')
          .select(['a.childId', 'c.archived'])
          .where('a.taskId', '=', taskId)
          .execute(),
      ]);
      return {
        task: {
          id: task.id,
          familyId: task.familyId,
          categoryId: task.categoryId,
          choiceGroupId: task.choiceGroupId ?? undefined,
          supportLevel: task.supportLevel as Task['supportLevel'],
          schoolEventId: task.schoolEventId ?? undefined,
          title: task.title,
          icon: task.icon,
          steps: steps.map((step) => ({
            id: step.id,
            position: step.position,
            text: step.text,
            image: step.image ?? undefined,
          })),
          recurrence: task.recurrence as unknown as Recurrence,
          period: (task.period as Period | null) ?? undefined,
          scheduledTime: toTime(task.scheduledTime),
          timerMinutes: task.timerMinutes ?? undefined,
          confirmationLevel: task.confirmationLevel as ConfirmationLevel,
          points: task.points as Points,
          freeOrder: task.freeOrder,
          archived: task.archived,
        } as Task,
        childIds: assignments.map((assignment) => assignment.childId),
        archivedChildIds: assignments
          .filter((assignment) => assignment.archived)
          .map((a) => a.childId),
      };
    },

    async listTaskOccurrences(taskId, fromDay) {
      const rows = await db
        .selectFrom('occurrence')
        .select([
          'id',
          'taskId',
          'childId',
          'day',
          'status',
          'position',
          'currentStep',
          'evidencePath',
          'pointsSnapshot',
          'titleSnapshot',
        ])
        .where('taskId', '=', taskId)
        .where('day', '>=', fromDay)
        .execute();
      return rows.map((row) => ({
        ...row,
        status: row.status as OccurrenceStatus,
        evidencePath: row.evidencePath ?? undefined,
        pointsSnapshot: row.pointsSnapshot as Points,
      })) as Occurrence[];
    },

    async insertOccurrences(familyId, occurrences) {
      if (occurrences.length === 0) return 0;
      const inserted = await db
        .insertInto('occurrence')
        .values(
          occurrences.map((occurrence) => ({
            familyId,
            taskId: occurrence.taskId,
            childId: occurrence.childId,
            day: occurrence.day,
            status: occurrence.status,
            position: occurrence.position,
            currentStep: occurrence.currentStep,
            pointsSnapshot: occurrence.pointsSnapshot,
            titleSnapshot: occurrence.titleSnapshot,
          })),
        )
        .onConflict((oc) => oc.columns(['taskId', 'childId', 'day']).doNothing())
        .returning('id')
        .execute();
      return inserted.length;
    },

    async updateOccurrenceSnapshots(occurrences) {
      for (const occurrence of occurrences) {
        await db
          .updateTable('occurrence')
          .set({
            titleSnapshot: occurrence.titleSnapshot,
            pointsSnapshot: occurrence.pointsSnapshot,
            updatedAt: sql`now()`,
          })
          .where('id', '=', occurrence.id)
          .where('status', '=', 'PENDING')
          .execute();
      }
    },

    async deleteOccurrences(ids) {
      if (ids.length === 0) return [];
      // The lock is the one requestHelp and startOccurrence take on the occurrence. Once it is held,
      // a child cannot start it or open a help request, so the status and the help check below are
      // the current ones. Ids are locked in order so two syncs cannot deadlock.
      const locked = await db
        .selectFrom('occurrence')
        .select(['id', 'status', 'taskId', 'childId', 'day'])
        .where('id', 'in', ids)
        .orderBy('id')
        .forUpdate()
        .execute();
      const pending = locked.filter((occurrence) => occurrence.status === 'PENDING');
      if (pending.length === 0) return [];
      const withHelp = await db
        .selectFrom('helpRequest')
        .select('occurrenceId')
        .where(
          'occurrenceId',
          'in',
          pending.map((occurrence) => occurrence.id),
        )
        .where('status', 'in', ['OPEN', 'ON_THE_WAY'])
        .execute();
      const helpIds = new Set(withHelp.map((request) => request.occurrenceId));
      const removableIds = pending
        .map((occurrence) => occurrence.id)
        .filter((id) => !helpIds.has(id));
      if (removableIds.length === 0) return [];
      // Frees the choice made for a removed occurrence, for its child and its day only.
      await sql`delete from daily_choice dc using occurrence o join task t on t.id = o.task_id
        where o.id = any(${removableIds}::uuid[])
        and dc.choice_group_id = t.choice_group_id
        and dc.child_id = o.child_id and dc.day = o.day
        and dc.chosen_task_id = o.task_id`.execute(db);
      const deleted = await db
        .deleteFrom('occurrence')
        .where('id', 'in', removableIds)
        .where('status', '=', 'PENDING')
        .returning('id')
        .execute();
      return deleted.map((row) => row.id);
    },

    async findChoiceGroup(id) {
      const group = await db
        .selectFrom('choiceGroup')
        .selectAll()
        .where('id', '=', id)
        .executeTakeFirst();
      if (!group) return undefined;
      const tasks = await db
        .selectFrom('task')
        .select('id')
        .where('choiceGroupId', '=', id)
        .where('archived', '=', false)
        .execute();
      return {
        id: group.id,
        familyId: group.familyId,
        title: group.title,
        taskIds: tasks.map((task) => task.id),
      };
    },

    async findDailyChoice(groupId, childId, day) {
      const row = await db
        .selectFrom('dailyChoice')
        .select(['choiceGroupId', 'childId', 'day', 'chosenTaskId'])
        .where('choiceGroupId', '=', groupId)
        .where('childId', '=', childId)
        .where('day', '=', day)
        .executeTakeFirst();
      return row ?? undefined;
    },

    async saveDailyChoice(choice) {
      await db
        .insertInto('dailyChoice')
        .values(choice)
        .onConflict((oc) =>
          oc
            .columns(['choiceGroupId', 'childId', 'day'])
            .doUpdateSet({ chosenTaskId: choice.chosenTaskId, updatedAt: sql`now()` }),
        )
        .execute();
    },
  };
}
