import { businessRules, DomainError, fail, ok, type Result } from '../shared';
import type { Occurrence } from '../tasks';

export const approvalDecisions = ['APPROVE', 'RETURN'] as const;
export type ApprovalDecision = (typeof approvalDecisions)[number];

export interface ApprovalRecord {
  occurrenceId: string;
  guardianId: string;
  decision: ApprovalDecision;
  message?: string | undefined;
  createdAt: Date;
}

export type ApprovalOutcome = 'APPROVED' | 'RETURNED' | 'ALREADY_HANDLED' | 'FAILED';

export interface ApprovalItemResult {
  occurrenceId: string;
  outcome: ApprovalOutcome;
  errorCode?: string | undefined;
}

type Approvable = Pick<Occurrence, 'id' | 'status'>;

function ensureSubmitted(occurrence: Approvable): Result<void, DomainError> {
  if (occurrence.status === 'SUBMITTED') return ok(undefined);
  if (occurrence.status === 'APPROVED') {
    return fail(
      new DomainError('OCCURRENCE_ALREADY_APPROVED', 'Occurrence was already approved', {
        occurrenceId: occurrence.id,
      }),
    );
  }
  return fail(
    new DomainError('INVALID_TRANSITION', `Cannot decide an occurrence in ${occurrence.status}`, {
      occurrenceId: occurrence.id,
      status: occurrence.status,
    }),
  );
}

export function approveOccurrence(
  occurrence: Approvable,
  guardianId: string,
  now: Date,
): Result<ApprovalRecord, DomainError> {
  const valid = ensureSubmitted(occurrence);
  return valid.success
    ? ok({ occurrenceId: occurrence.id, guardianId, decision: 'APPROVE', createdAt: now })
    : valid;
}

export function validateReturnMessage(message: string | undefined): Result<string, DomainError> {
  const trimmed = message?.trim() ?? '';
  return trimmed.length > 0 && trimmed.length <= businessRules.returnMessage.maxLength
    ? ok(trimmed)
    : fail(
        new DomainError(
          'RETURN_MESSAGE_REQUIRED',
          `A short guidance message (up to ${businessRules.returnMessage.maxLength} characters) is required`,
        ),
      );
}

export function returnOccurrence(
  occurrence: Approvable,
  guardianId: string,
  message: string | undefined,
  now: Date,
): Result<ApprovalRecord, DomainError> {
  const valid = ensureSubmitted(occurrence);
  if (!valid.success) return valid;
  const validMessage = validateReturnMessage(message);
  if (!validMessage.success) return validMessage;
  return ok({
    occurrenceId: occurrence.id,
    guardianId,
    decision: 'RETURN',
    message: validMessage.data,
    createdAt: now,
  });
}

export function toApprovalItemResult(
  occurrenceId: string,
  result: Result<ApprovalRecord, DomainError>,
): ApprovalItemResult {
  if (result.success) {
    return {
      occurrenceId,
      outcome: result.data.decision === 'APPROVE' ? 'APPROVED' : 'RETURNED',
    };
  }
  if (result.error.code === 'OCCURRENCE_ALREADY_APPROVED') {
    return { occurrenceId, outcome: 'ALREADY_HANDLED', errorCode: result.error.code };
  }
  return { occurrenceId, outcome: 'FAILED', errorCode: result.error.code };
}
