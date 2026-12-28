import type { AppResult, NotificationItem, NotificationsRepository } from '@app/application';
import { fail, ok } from '@app/domain';
import type { Json } from '../database.types';
import { remoteError, writtenResult, type DbClient } from '../supabase';

export class SupabaseNotificationsRepository implements NotificationsRepository {
  constructor(private readonly supabase: DbClient) {}

  async list(limit: number): Promise<AppResult<NotificationItem[]>> {
    const { data, error } = await this.supabase
      .from('notification')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);
    if (error) return fail(remoteError(error));
    return ok(
      (data ?? []).map((row) => ({
        id: row.id,
        kind: row.kind,
        payload: (row.payload ?? {}) as Record<string, Json>,
        readAt: row.read_at ?? undefined,
        createdAt: row.created_at,
      })),
    );
  }

  async markRead(id: string) {
    return writtenResult(
      await this.supabase
        .from('notification')
        .update({ read_at: new Date().toISOString() })
        .eq('id', id)
        .select('id'),
    );
  }
}
