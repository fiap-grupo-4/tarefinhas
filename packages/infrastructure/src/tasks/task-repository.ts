import type { TaskRepository, TaskWithAssignments } from '@app/application';
import { taskSchema, type Task, type TaskStep } from '@app/domain';
import type { Json } from '../database.types';
import type { DbClient } from '../supabase';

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
  return { task, childIds: (row.task_assignment ?? []).map((entry) => entry.child_id) };
}

export class SupabaseTaskRepository implements TaskRepository {
  constructor(private readonly supabase: DbClient) {}

  async list(options?: { includeArchived?: boolean }) {
    let query = this.supabase.from('task').select(TASK_SELECT).order('title');
    if (!options?.includeArchived) query = query.eq('archived', false);
    const { data } = await query;
    return ((data ?? []) as TaskRow[]).map(toTask);
  }

  async get(id: string) {
    const { data } = await this.supabase
      .from('task')
      .select(TASK_SELECT)
      .eq('id', id)
      .maybeSingle();
    return data ? toTask(data as TaskRow) : undefined;
  }

  async save(task: Task, childIds: string[]) {
    const row = {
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
    };
    const { data: updated } = await this.supabase
      .from('task')
      .update({
        category_id: row.category_id,
        title: row.title,
        icon: row.icon,
        recurrence: row.recurrence,
        period: row.period,
        scheduled_time: row.scheduled_time,
        timer_minutes: row.timer_minutes,
        confirmation_level: row.confirmation_level,
        points: row.points,
        free_order: row.free_order,
        archived: row.archived,
        support_level: row.support_level,
        choice_group_id: row.choice_group_id,
        school_event_id: row.school_event_id,
        updated_at: new Date().toISOString(),
      })
      .eq('id', task.id)
      .select('id');
    if (!updated?.length) await this.supabase.from('task').insert(row);
    await this.supabase.from('task_step').delete().eq('task_id', task.id);
    if (task.steps?.length) {
      await this.supabase.from('task_step').insert(
        task.steps.map((step) => ({
          id: step.id,
          task_id: task.id,
          position: step.position,
          text: step.text,
          image: step.image ?? null,
        })),
      );
    }
    await this.supabase.from('task_assignment').delete().eq('task_id', task.id);
    if (childIds.length) {
      await this.supabase.from('task_assignment').insert(
        childIds.map((childId) => ({
          task_id: task.id,
          child_id: childId,
          family_id: task.familyId,
        })),
      );
    }
  }
}
