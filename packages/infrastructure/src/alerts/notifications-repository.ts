import type { NotificationItem, NotificationsRepository } from '@app/application';
import type { Json } from '../database.types';
import type { DbClient } from '../supabase';

export class SupabaseNotificationsRepository implements NotificationsRepository {
  constructor(private readonly supabase: DbClient) {}

  async list(limit: number): Promise<NotificationItem[]> {
    const { data } = await this.supabase
      .from('notification')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);
    return (data ?? []).map((row) => ({
      id: row.id,
      kind: row.kind,
      payload: (row.payload ?? {}) as Record<string, Json>,
      readAt: row.read_at ?? undefined,
      createdAt: row.created_at,
    }));
  }

  async markRead(id: string) {
    await this.supabase
      .from('notification')
      .update({ read_at: new Date().toISOString() })
      .eq('id', id);
  }
}
