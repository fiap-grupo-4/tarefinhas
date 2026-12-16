import type { SchoolEventRepository } from '@app/application';
import type { SchoolEvent, SchoolEventType } from '@app/domain';
import type { DbClient } from '../supabase';

type Row = {
  id: string;
  family_id: string;
  child_id: string;
  type: string;
  title: string;
  day: string;
  start_time: string | null;
};

function toEvent(row: Row): SchoolEvent {
  return {
    id: row.id,
    familyId: row.family_id,
    childId: row.child_id,
    type: row.type as SchoolEventType,
    title: row.title,
    day: row.day,
    ...(row.start_time ? { startTime: row.start_time.slice(0, 5) } : {}),
  };
}

export class SupabaseSchoolEventRepository implements SchoolEventRepository {
  constructor(private readonly supabase: DbClient) {}

  async list(options: { childId?: string | undefined; from: string; to: string }) {
    let query = this.supabase
      .from('school_event')
      .select('*')
      .gte('day', options.from)
      .lte('day', options.to)
      .order('day')
      .order('start_time', { nullsFirst: false });
    if (options.childId) query = query.eq('child_id', options.childId);
    const { data } = await query;
    return (data ?? []).map(toEvent);
  }

  async get(id: string) {
    const { data } = await this.supabase
      .from('school_event')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    return data ? toEvent(data) : undefined;
  }

  async save(event: SchoolEvent) {
    await this.supabase.from('school_event').upsert({
      id: event.id,
      family_id: event.familyId,
      child_id: event.childId,
      type: event.type,
      title: event.title,
      day: event.day,
      start_time: event.startTime ?? null,
    });
  }

  async delete(id: string) {
    await this.supabase.from('school_event').delete().eq('id', id);
  }
}
