import type {
  AppResult,
  ConfirmationGateway,
  ConfirmationQueueItem,
  ApprovalHistoryItem,
} from '@app/application';
import { fail, ok, type ConfirmationLevel } from '@app/domain';
import { apiCall, type ApiClient } from '../api-client';
import { remoteError, type DbClient } from '../supabase';

const EVIDENCE_BUCKET = 'evidence';
const EVIDENCE_URL_TTL_SECONDS = 300;

/**
 * Plain folders and a file name with an extension. The path was sent by a child device and is
 * signed with the guardian's session, so anything a URL parser could rewrite is refused.
 */
const SAFE_EVIDENCE_PATH = /^(?:[\w-]+\/)+[\w-]+\.\w+$/;

export class HybridConfirmationGateway implements ConfirmationGateway {
  constructor(
    private readonly supabase: DbClient,
    private readonly api: ApiClient,
  ) {}

  async queue(options?: {
    childId?: string | undefined;
  }): Promise<AppResult<ConfirmationQueueItem[]>> {
    let query = this.supabase.from('confirmation_queue').select('*').order('submitted_at');
    if (options?.childId) query = query.eq('child_id', options.childId);
    const { data, error } = await query;
    if (error) return fail(remoteError(error));
    const rows = data ?? [];
    const items = await Promise.all(
      rows.map(async (row) => {
        let evidenceUrl: string | undefined;
        let evidenceUnavailable: true | undefined;
        if (row.evidence_path && SAFE_EVIDENCE_PATH.test(row.evidence_path)) {
          const signed = await this.supabase.storage
            .from(EVIDENCE_BUCKET)
            .createSignedUrl(row.evidence_path, EVIDENCE_URL_TTL_SECONDS);
          evidenceUrl = signed.data?.signedUrl;
        }
        // One unreadable photo must not hide the rest of the queue.
        if (row.evidence_path && !evidenceUrl) evidenceUnavailable = true;
        return {
          occurrenceId: row.occurrence_id,
          childId: row.child_id,
          childNickname: row.child_nickname,
          childAvatar: row.child_avatar,
          title: row.title,
          icon: row.icon,
          confirmationLevel: row.confirmation_level as ConfirmationLevel,
          points: row.points,
          evidenceUrl,
          ...(evidenceUnavailable ? { evidenceUnavailable } : {}),
          day: row.day,
          submittedAt: row.submitted_at ?? undefined,
        };
      }),
    );
    return ok(items);
  }

  decide(
    input: { occurrenceId: string; decision: 'APPROVE' | 'RETURN'; message?: string | undefined },
    idempotencyKey: string,
  ) {
    return apiCall(
      this.api.POST('/approvals', {
        headers: { 'Idempotency-Key': idempotencyKey },
        body: {
          occurrenceId: input.occurrenceId,
          decision: input.decision,
          ...(input.message !== undefined ? { message: input.message } : {}),
        },
      }),
    );
  }

  async approveBatch(occurrenceIds: string[], idempotencyKey: string) {
    const result = await apiCall(
      this.api.POST('/approvals/batch', {
        headers: { 'Idempotency-Key': idempotencyKey },
        body: { occurrenceIds },
      }),
    );
    return result.success ? ({ ...result, data: result.data.results } as const) : result;
  }

  async history(options: { childId?: string | undefined; limit: number }) {
    const result = await apiCall(
      this.api.GET('/approvals/history', {
        params: {
          query: {
            ...(options.childId ? { childId: options.childId } : {}),
            limit: options.limit,
          },
        },
      }),
    );
    return result.success
      ? ({ success: true, data: result.data as ApprovalHistoryItem[] } as const)
      : result;
  }
}
