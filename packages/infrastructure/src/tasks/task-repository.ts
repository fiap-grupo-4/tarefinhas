import type { TaskRepository, TaskWithAssignments } from '@app/application';
import { fail, ok, taskSchema, type Task, type TaskStep } from '@app/domain';
import type { Json } from '../database.types';
import { remoteError, type DbClient } from '../supabase';

const TASK_SELECT = '*, task_step(*), task_assignment(child_id)';

type TaskRow = {
  id: string;
  family_id: string;
  category_id: string;
  title: string;
  icon: string;
  recurrence: Json;
  period: string | null;
  scheduled_time: string | null;
  timer_minutes: number | null;
  confirmation_level: string;
  points: number;
  free_order: boolean;
  archived: boolean;
  support_level: string;
  choice_group_id: string | null;
  school_event_id: string | null;
  updated_at: string;
  task_step?: { id: string; position: number; text: string; image: string | null }[] | null;
  task_assignment?: { child_id: string }[] | null;
};

function toTask(row: TaskRow): TaskWithAssignments {
  const steps: TaskStep[] = (row.task_step ?? [])
    .slice()
    .sort((a, b) => a.position - b.position)
    .map((step) => ({
      id: step.id,
      position: step.position,
      text: step.text,
      ...(step.image ? { image: step.image } : {}),
    }));
  const task = taskSchema.parse({
    id: row.id,
    familyId: row.family_id,
    categoryId: row.category_id,
    title: row.title,
    icon: row.icon,
    recurrence: row.recurrence,
    period: row.period ?? undefined,
    scheduledTime: row.scheduled_time?.slice(0, 5) ?? undefined,
    timerMinutes: row.timer_minutes ?? undefined,
    confirmationLevel: row.confirmation_level,
    points: row.points,
    freeOrder: row.free_order,
    archived: row.archived,
    supportLevel: row.support_level,
    choiceGroupId: row.choice_group_id ?? undefined,
    schoolEventId: row.school_event_id ?? undefined,
    steps,
  });
  return {
    task,
    childIds: (row.task_assignment ?? []).map((entry) => entry.child_id),
    // Kept as the database sent it: a Date would drop the microseconds.
    updatedAt: row.updated_at,
  };
}

export class SupabaseTaskRepository implements TaskRepository {
  constructor(private readonly supabase: DbClient) {}

  async list(options?: { includeArchived?: boolean }) {
    let query = this.supabase.from('task').select(TASK_SELECT).order('title');
    if (!options?.includeArchived) query = query.eq('archived', false);
    const { data, error } = await query;
    return error ? fail(remoteError(error)) : ok(((data ?? []) as TaskRow[]).map(toTask));
  }

  async get(id: string) {
    // A command reads before it writes: a lost read is reported at once, not repeated for seconds.
    const { data, error } = await this.supabase
      .from('task')
      .select(TASK_SELECT)
      .eq('id', id)
      .retry(false)
      .maybeSingle();
    if (error) return fail(remoteError(error));
    return ok(data ? toTask(data as TaskRow) : undefined);
  }

  async save(task: Task, childIds: string[], expectedUpdatedAt?: string) {
    const { data, error } = await this.supabase.rpc('save_task', {
      p_task: {
        id: task.id,
        family_id: task.familyId,
        category_id: task.categoryId,
        title: task.title,
        icon: task.icon,
        recurrence: task.recurrence,
        period: task.period ?? null,
        scheduled_time: task.scheduledTime ?? null,
        timer_minutes: task.timerMinutes ?? null,
        confirmation_level: task.confirmationLevel,
        points: task.points,
        free_order: task.freeOrder,
        archived: task.archived,
        support_level: task.supportLevel,
        choice_group_id: task.choiceGroupId ?? null,
        school_event_id: task.schoolEventId ?? null,
      },
      p_steps: (task.steps ?? []).map((step) => ({
        id: step.id,
        position: step.position,
        text: step.text,
        image: step.image ?? null,
      })),
      p_child_ids: childIds,
      ...(expectedUpdatedAt === undefined ? {} : { p_expected_updated_at: expectedUpdatedAt }),
    });
    return error ? fail(remoteError(error)) : ok(data);
  }
}
