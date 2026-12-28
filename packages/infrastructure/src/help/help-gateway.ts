import type {
  AppResult,
  HelpGateway,
  HelpRequestRange,
  HelpRequestSummary,
} from '@app/application';
import { fail, ok, type HelpAnswer, type HelpRequestStatus } from '@app/domain';
import { apiCall, type ApiClient } from '../api-client';
import { remoteError, type DbClient } from '../supabase';

type Embedded<T> = T | T[] | null;

interface HelpRow {
  id: string;
  occurrence_id: string;
  child_id: string;
  status: string;
  created_at: string;
  child: Embedded<{ nickname: string }>;
  occurrence: Embedded<{ title_snapshot: string; day?: string }>;
}

const single = <T>(value: Embedded<T>) => (Array.isArray(value) ? value[0] : (value ?? undefined));

function toSummary(row: HelpRow): HelpRequestSummary {
  return {
    id: row.id,
    occurrenceId: row.occurrence_id,
    childId: row.child_id,
    childNickname: single(row.child)?.nickname ?? '',
    taskTitle: single(row.occurrence)?.title_snapshot ?? '',
    status: row.status as HelpRequestStatus,
    createdAt: row.created_at,
  };
}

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

  async listActive(): Promise<AppResult<HelpRequestSummary[]>> {
    const { data, error } = await this.supabase
      .from('help_request')
      .select('*, child(nickname), occurrence(title_snapshot)')
      .in('status', ['OPEN', 'ON_THE_WAY'])
      .order('created_at', { ascending: false });
    if (error) return fail(remoteError(error));
    return ok(((data ?? []) as unknown as HelpRow[]).map(toSummary));
  }

  async listByDay({ childId, from, to }: HelpRequestRange) {
    const { data, error } = await this.supabase
      .from('help_request')
      .select('*, child(nickname), occurrence!inner(title_snapshot, day)')
      .eq('child_id', childId)
      .gte('occurrence.day', from)
      .lte('occurrence.day', to)
      .order('created_at');
    if (error) return fail(remoteError(error));
    return ok(
      (data as unknown as HelpRow[])
        .map((row) => ({ ...toSummary(row), day: single(row.occurrence)?.day ?? '' }))
        // Stable: requests of the same day keep their creation order.
        .sort((a, b) => a.day.localeCompare(b.day)),
    );
  }
}
