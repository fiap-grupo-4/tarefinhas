import type { ChildRepository } from '@app/application';
import { fail, ok, type Child } from '@app/domain';
import { remoteError, writtenResult, type DbClient } from '../supabase';

type Row = {
  id: string;
  family_id: string;
  nickname: string;
  avatar: string;
  school_stage: string;
  archived: boolean;
};

function toChild(row: Row): Child {
  return {
    id: row.id,
    familyId: row.family_id,
    nickname: row.nickname,
    avatar: row.avatar,
    schoolStage: row.school_stage,
    archived: row.archived,
  };
}

export class SupabaseChildRepository implements ChildRepository {
  constructor(private readonly supabase: DbClient) {}

  async list(options?: { includeArchived?: boolean }) {
    let query = this.supabase.from('child').select('*').order('nickname');
    if (!options?.includeArchived) query = query.eq('archived', false);
    const { data, error } = await query;
    return error ? fail(remoteError(error)) : ok((data ?? []).map(toChild));
  }

  async get(id: string) {
    const { data, error } = await this.supabase
      .from('child')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    return error ? fail(remoteError(error)) : ok(data ? toChild(data) : undefined);
  }

  async save(child: Child) {
    return writtenResult(
      await this.supabase
        .from('child')
        .upsert({
          id: child.id,
          family_id: child.familyId,
          nickname: child.nickname,
          avatar: child.avatar,
          school_stage: child.schoolStage,
          archived: child.archived,
        })
        .select('id'),
    );
  }
}
