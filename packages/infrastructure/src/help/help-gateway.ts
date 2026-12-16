import type { HelpGateway, HelpRequestSummary } from '@app/application';
import type { HelpAnswer, HelpRequestStatus } from '@app/domain';
import { apiCall, type ApiClient } from '../api-client';
import type { DbClient } from '../supabase';

export class HybridHelpGateway implements HelpGateway {
  constructor(
    private readonly api: ApiClient,
    private readonly supabase: DbClient,
  ) {}

  request(occurrenceId: string, idempotencyKey: string) {
    return apiCall(
      this.api.POST('/occurrences/{occurrenceId}/help', {
        params: { path: { occurrenceId } },
        headers: { 'Idempotency-Key': idempotencyKey },
      }),
    );
  }

  answer(helpRequestId: string, answer: HelpAnswer, idempotencyKey: string) {
    return apiCall(
      this.api.POST('/help-requests/{helpRequestId}/answer', {
        params: { path: { helpRequestId } },
        headers: { 'Idempotency-Key': idempotencyKey },
        body: { answer },
      }),
    );
  }

  async listActive(): Promise<HelpRequestSummary[]> {
    const { data } = await this.supabase
      .from('help_request')
      .select('*, child(nickname), occurrence(title_snapshot)')
      .in('status', ['OPEN', 'ON_THE_WAY'])
      .order('created_at', { ascending: false });
    return (data ?? []).map((row) => {
      const child = row.child as { nickname: string } | { nickname: string }[] | null;
      const occurrence = row.occurrence as
        { title_snapshot: string } | { title_snapshot: string }[] | null;
      return {
        id: row.id,
        occurrenceId: row.occurrence_id,
        childId: row.child_id,
        childNickname: Array.isArray(child) ? (child[0]?.nickname ?? '') : (child?.nickname ?? ''),
        taskTitle: Array.isArray(occurrence)
          ? (occurrence[0]?.title_snapshot ?? '')
          : (occurrence?.title_snapshot ?? ''),
        status: row.status as HelpRequestStatus,
        createdAt: row.created_at,
      };
    });
  }
}
