import {
  fail,
  ok,
  validateReturnMessage,
  type ApprovalDecision,
  type ApprovalItemResult,
  type ConfirmationLevel,
  type OccurrenceStatus,
} from '@app/domain';
import {
  appError,
  fromDomain,
  type AppResult,
  type IdempotencyKeyFactory,
  type UseCase,
} from '../shared';

export interface ConfirmationQueueItem {
  occurrenceId: string;
  childId: string;
  childNickname: string;
  childAvatar: string;
  title: string;
  icon: string;
  confirmationLevel: ConfirmationLevel;
  points: number;
  evidenceUrl?: string | undefined;
  /** There is a photo, but its link could not be created. Offer to reload. */
  evidenceUnavailable?: boolean | undefined;
  day: string;
  submittedAt?: string | undefined;
}

export interface DecisionResult {
  occurrenceId: string;
  status: OccurrenceStatus;
  pointsCredited: number;
  experienceGained: number;
  balance: number;
}

export interface ApprovalHistoryItem {
  occurrenceId: string;
  childId: string;
  childNickname: string;
  title: string;
  guardianName: string | null;
  decision: ApprovalDecision;
  message: string | null;
  createdAt: string;
}

export interface ConfirmationGateway {
  queue(options?: { childId?: string | undefined }): Promise<AppResult<ConfirmationQueueItem[]>>;
  decide(
    input: { occurrenceId: string; decision: ApprovalDecision; message?: string | undefined },
    idempotencyKey: string,
  ): Promise<AppResult<DecisionResult>>;
  approveBatch(
    occurrenceIds: string[],
    idempotencyKey: string,
  ): Promise<AppResult<ApprovalItemResult[]>>;
  history(options: {
    childId?: string | undefined;
    limit: number;
  }): Promise<AppResult<ApprovalHistoryItem[]>>;
}

export class GetConfirmationQueue implements UseCase<
  { childId?: string | undefined },
  ConfirmationQueueItem[]
> {
  constructor(private readonly confirmations: ConfirmationGateway) {}

  async execute(input: { childId?: string | undefined } = {}) {
    return this.confirmations.queue(input);
  }
}

export class ApproveOccurrences implements UseCase<
  { occurrenceIds: string[] },
  ApprovalItemResult[]
> {
  constructor(
    private readonly deps: { confirmations: ConfirmationGateway; keys: IdempotencyKeyFactory },
  ) {}

  async execute(input: { occurrenceIds: string[] }) {
    const ids = [...new Set(input.occurrenceIds)];
    if (ids.length === 0) return fail(appError('VALIDATION_ERROR', 'Select at least one task'));
    if (ids.length > 1) return this.deps.confirmations.approveBatch(ids, this.deps.keys.create());
    const occurrenceId = ids[0] as string;
    const result = await this.deps.confirmations.decide(
      { occurrenceId, decision: 'APPROVE' },
      this.deps.keys.create(),
    );
    if (result.success) return ok([{ occurrenceId, outcome: 'APPROVED' as const }]);
    return result.error.code === 'OCCURRENCE_ALREADY_APPROVED'
      ? ok([{ occurrenceId, outcome: 'ALREADY_HANDLED' as const, errorCode: result.error.code }])
      : result;
  }
}

export class ReturnOccurrence implements UseCase<
  { occurrenceId: string; message: string },
  DecisionResult
> {
  constructor(
    private readonly deps: { confirmations: ConfirmationGateway; keys: IdempotencyKeyFactory },
  ) {}

  async execute(input: { occurrenceId: string; message: string }) {
    const message = fromDomain(validateReturnMessage(input.message));
    if (!message.success) return message;
    return this.deps.confirmations.decide(
      { occurrenceId: input.occurrenceId, decision: 'RETURN', message: message.data },
      this.deps.keys.create(),
    );
  }
}

export class GetApprovalHistory implements UseCase<
  { childId?: string | undefined; limit?: number },
  ApprovalHistoryItem[]
> {
  constructor(private readonly confirmations: ConfirmationGateway) {}

  execute(input: { childId?: string | undefined; limit?: number } = {}) {
    return this.confirmations.history({ childId: input.childId, limit: input.limit ?? 50 });
  }
}
