import { appError, type DigestScheduleRepository } from '@app/application';
import { fail, ok } from '@app/domain';
import { remoteError, type DbClient } from '../supabase';

const noGuardian = () => fail(appError('NOT_FOUND', 'Guardian not found'));

export class SupabaseDigestScheduleRepository implements DigestScheduleRepository {
  constructor(private readonly supabase: DbClient) {}

  private async userId() {
    const { data, error } = await this.supabase.auth.getUser();
    if (error) return fail(remoteError(error));
    return data.user ? ok(data.user.id) : noGuardian();
  }

  async get() {
    const user = await this.userId();
    if (!user.success) return user;
    const { data, error } = await this.supabase
      .from('guardian')
      .select('digest_time')
      .eq('auth_user_id', user.data)
      .maybeSingle();
    if (error) return fail(remoteError(error));
    return data ? ok({ digestTime: data.digest_time?.slice(0, 5) ?? null }) : noGuardian();
  }

  async save(digestTime: string | null) {
    const user = await this.userId();
    if (!user.success) return user;
    const { data, error } = await this.supabase
      .from('guardian')
      .update({ digest_time: digestTime })
      .eq('auth_user_id', user.data)
      .select('id');
    if (error) return fail(remoteError(error));
    return data.length ? ok(undefined) : noGuardian();
  }
}
