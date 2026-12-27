import { appError, type DigestScheduleRepository } from '@app/application';
import { fail, ok } from '@app/domain';
import { remoteError, type DbClient } from '../supabase';

const noGuardian = () => fail(appError('NOT_FOUND', 'Guardian not found'));

export class SupabaseDigestScheduleRepository implements DigestScheduleRepository {
  constructor(private readonly supabase: DbClient) {}

  private async userId() {
    const { data } = await this.supabase.auth.getUser();
    return data.user?.id;
  }

  async get() {
    const userId = await this.userId();
    if (!userId) return noGuardian();
    const { data, error } = await this.supabase
      .from('guardian')
      .select('digest_time')
      .eq('auth_user_id', userId)
      .maybeSingle();
    if (error) return fail(remoteError(error));
    return data ? ok({ digestTime: data.digest_time?.slice(0, 5) ?? null }) : noGuardian();
  }

  async save(digestTime: string | null) {
    const userId = await this.userId();
    if (!userId) return noGuardian();
    const { data, error } = await this.supabase
      .from('guardian')
      .update({ digest_time: digestTime })
      .eq('auth_user_id', userId)
      .select('id');
    if (error) return fail(remoteError(error));
    return data.length ? ok(undefined) : noGuardian();
  }
}
