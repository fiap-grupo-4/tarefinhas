import type { MyDayEntry, MyDayQuery, WeeklyPanelQuery } from '@app/application';
import type {
  ConfirmationLevel,
  OccurrenceStatus,
  Period,
  SchoolEventType,
  SupportLevel,
} from '@app/domain';
import { fail, ok } from '@app/domain';
import { remoteError, type DbClient } from '../supabase';

type MyDayRow = {
  id: string | null;
  item_type: string | null;
  family_id: string | null;
  child_id: string | null;
  day: string | null;
  title: string | null;
  icon: string | null;
  period: string | null;
  scheduled_time: string | null;
  status: string | null;
  position: number | null;
  current_step: number | null;
  step_count: number | null;
  timer_minutes: number | null;
  confirmation_level: string | null;
  free_order: boolean | null;
  choice_group_id: string | null;
  points: number | null;
  task_id: string | null;
  school_event_type: string | null;
  support_level: string | null;
};

function toEntry(row: MyDayRow): MyDayEntry {
  const base = {
    id: row.id ?? '',
    title: row.title ?? '',
    icon: row.icon ?? 'check',
    period: (row.period ?? 'MORNING') as Period,
    scheduledTime: row.scheduled_time?.slice(0, 5) ?? undefined,
  };
  if (row.item_type === 'SCHOOL_EVENT') {
    return {
      ...base,
      kind: 'SCHOOL_EVENT',
      schoolEventType: (row.school_event_type ?? 'EVENT') as SchoolEventType,
    };
  }
  return {
    ...base,
    kind: 'OCCURRENCE',
    status: (row.status ?? 'PENDING') as OccurrenceStatus,
    position: row.position ?? 0,
    currentStep: row.current_step ?? undefined,
    stepCount: row.step_count ?? undefined,
    timerMinutes: row.timer_minutes ?? undefined,
    confirmationLevel: (row.confirmation_level ?? undefined) as ConfirmationLevel | undefined,
    freeOrder: row.free_order ?? undefined,
    choiceGroupId: row.choice_group_id ?? undefined,
    points: row.points ?? undefined,
    taskId: row.task_id ?? undefined,
    supportLevel: (row.support_level ?? undefined) as SupportLevel | undefined,
  };
}

export class SupabaseMyDayQuery implements MyDayQuery {
  constructor(private readonly supabase: DbClient) {}

  async items(childId: string, day: string) {
    const { data, error } = await this.supabase
      .from('my_day')
      .select('*')
      .eq('child_id', childId)
      .eq('day', day)
      .order('scheduled_time', { nullsFirst: false })
      .order('position');
    if (error) return fail(remoteError(error));
    return ok(((data ?? []) as MyDayRow[]).map(toEntry));
  }
}

export class SupabaseWeeklyPanelQuery implements WeeklyPanelQuery {
  constructor(private readonly supabase: DbClient) {}

  // my_day leaves out the alternatives the child did not choose, and keeps every past day and archived task.
  async occurrences(childId: string, from: string, to: string) {
    const { data, error } = await this.supabase
      .from('my_day')
      .select('day, status')
      .eq('item_type', 'OCCURRENCE')
      .eq('child_id', childId)
      .gte('day', from)
      .lte('day', to);
    if (error) return fail(remoteError(error));
    return ok(
      (data ?? []).flatMap((row) =>
        row.day ? [{ day: row.day, status: (row.status ?? 'PENDING') as OccurrenceStatus }] : [],
      ),
    );
  }
}
