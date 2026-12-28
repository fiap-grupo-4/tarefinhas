import type { AppResult, ProgressQuery, ProgressSnapshot } from '@app/application';
import { fail, ok } from '@app/domain';
import { apiCall, type ApiClient } from '../api-client';
import { remoteError, type DbClient } from '../supabase';

export class HybridProgressQuery implements ProgressQuery {
  constructor(
    private readonly supabase: DbClient,
    private readonly api: ApiClient,
  ) {}

  async progress(childId: string): Promise<AppResult<ProgressSnapshot>> {
    const result = await apiCall(
      this.api.GET('/children/{childId}/progress', { params: { path: { childId } } }),
    );
    if (!result.success) return result;
    const { data: recentRows, error } = await this.supabase
      .from('weekly_panel')
      .select('day, done')
      .eq('child_id', childId)
      .order('day', { ascending: false })
      .limit(7);
    if (error) return fail(remoteError(error));
    return ok({
      balance: result.data.balance,
      skills: result.data.skills.map((skill) => ({
        skillCode: skill.skillCode,
        skillName: skill.skillName,
        experience: skill.experience,
      })),
      achievements: result.data.achievements,
      recentDays: (recentRows ?? []).map((row) => ({ day: row.day, completed: row.done ?? 0 })),
    });
  }

  async statement(childId: string, limit: number) {
    const result = await apiCall(
      this.api.GET('/children/{childId}/points-statement', { params: { path: { childId } } }),
    );
    if (!result.success) return result;
    return ok(
      result.data.entries.slice(0, limit).map((entry) => ({
        amount: entry.amount,
        reason: entry.reason,
        createdAt: entry.createdAt,
      })),
    );
  }
}
