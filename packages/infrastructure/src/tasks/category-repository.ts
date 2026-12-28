import type { CategoryRepository } from '@app/application';
import { fail, ok, type DefaultSkill } from '@app/domain';
import { remoteError, type DbClient } from '../supabase';

export class SupabaseCategoryRepository implements CategoryRepository {
  constructor(private readonly supabase: DbClient) {}

  async list() {
    const { data, error } = await this.supabase
      .from('category')
      .select('id, family_id, name, icon, skill!inner(code)')
      .order('name');
    if (error) return fail(remoteError(error));
    return ok(
      data.map((row) => ({
        id: row.id,
        ...(row.family_id ? { familyId: row.family_id } : {}),
        skill: (row.skill as unknown as { code: string }).code as DefaultSkill,
        name: row.name,
        icon: row.icon,
      })),
    );
  }
}
