import type { BalanceQuery, RedemptionGateway, RedemptionSummary } from '@app/application';
import type { RedemptionStatus } from '@app/domain';
import { apiCall, type ApiClient } from '../api-client';
import type { DbClient } from '../supabase';

export class ApiRedemptionGateway implements RedemptionGateway {
  constructor(
    private readonly api: ApiClient,
    private readonly supabase: DbClient,
  ) {}

  request(rewardId: string, idempotencyKey: string) {
    return apiCall(
      this.api.POST('/redemptions', {
        headers: { 'Idempotency-Key': idempotencyKey },
        body: { rewardId },
      }),
    );
  }

  deliver(redemptionId: string, idempotencyKey: string) {
    return apiCall(
      this.api.POST('/redemptions/{redemptionId}/deliver', {
        params: { path: { redemptionId } },
        headers: { 'Idempotency-Key': idempotencyKey },
      }),
    );
  }

  cancel(redemptionId: string, idempotencyKey: string) {
    return apiCall(
      this.api.POST('/redemptions/{redemptionId}/cancel', {
        params: { path: { redemptionId } },
        headers: { 'Idempotency-Key': idempotencyKey },
      }),
    );
  }

  async list(options: { status?: RedemptionStatus | undefined }): Promise<RedemptionSummary[]> {
    let query = this.supabase
      .from('redemption')
      .select('*, child(nickname)')
      .order('requested_at', { ascending: false });
    if (options.status) query = query.eq('status', options.status);
    const { data } = await query;
    return (data ?? []).map((row) => {
      const child = row.child as { nickname: string } | { nickname: string }[] | null;
      const nickname = Array.isArray(child) ? child[0]?.nickname : child?.nickname;
      return {
        id: row.id,
        rewardId: row.reward_id,
        childId: row.child_id,
        childNickname: nickname ?? '',
        title: row.title_snapshot,
        cost: row.cost_snapshot,
        status: row.status as RedemptionStatus,
        requestedAt: row.requested_at,
      };
    });
  }
}

export class SupabaseBalanceQuery implements BalanceQuery {
  constructor(private readonly supabase: DbClient) {}

  async balance(childId: string) {
    const { data } = await this.supabase
      .from('child_balance')
      .select('balance')
      .eq('child_id', childId)
      .maybeSingle();
    return data?.balance ?? 0;
  }
}
