import type { RewardRepository } from '@app/application';
import { fail, ok, type Reward } from '@app/domain';
import { remoteError, writtenResult, type DbClient } from '../supabase';

type Row = {
  id: string;
  family_id: string;
  title: string;
  icon: string;
  cost: number;
  archived: boolean;
};

function toReward(row: Row): Reward {
  return {
    id: row.id,
    familyId: row.family_id,
    title: row.title,
    icon: row.icon,
    cost: row.cost,
    archived: row.archived,
  };
}

export class SupabaseRewardRepository implements RewardRepository {
  constructor(private readonly supabase: DbClient) {}

  async list(options?: { includeArchived?: boolean }) {
    let query = this.supabase.from('reward').select('*').order('cost');
    if (!options?.includeArchived) query = query.eq('archived', false);
    const { data, error } = await query;
    return error ? fail(remoteError(error)) : ok((data ?? []).map(toReward));
  }

  async get(id: string) {
    const { data, error } = await this.supabase
      .from('reward')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    return error ? fail(remoteError(error)) : ok(data ? toReward(data) : undefined);
  }

  async save(reward: Reward) {
    const updated = await this.supabase
      .from('reward')
      .update({
        title: reward.title,
        icon: reward.icon,
        cost: reward.cost,
        archived: reward.archived,
        updated_at: new Date().toISOString(),
      })
      .eq('id', reward.id)
      .select('id');
    if (updated.error) return fail(remoteError(updated.error));
    if (updated.data?.length) return ok(undefined);
    return writtenResult(
      await this.supabase
        .from('reward')
        .insert({
          id: reward.id,
          family_id: reward.familyId,
          title: reward.title,
          icon: reward.icon,
          cost: reward.cost,
          archived: reward.archived,
        })
        .select('id'),
    );
  }
}
