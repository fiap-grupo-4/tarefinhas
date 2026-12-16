import { DomainError } from './errors';
import type { OccurrenceStatus } from './occurrence';
import { fail, ok, type Result } from './result';
import type { ConfirmationLevel } from './task';

export type OccurrenceEvent = 'START' | 'SUBMIT' | 'APPROVE' | 'RETURN' | 'CLOSE_DAY';

export function transitionOccurrence(
  status: OccurrenceStatus,
  confirmationLevel: ConfirmationLevel,
  event: OccurrenceEvent,
): Result<OccurrenceStatus, DomainError> {
  if (event === 'START' && (status === 'PENDING' || status === 'RETURNED')) {
    return ok('IN_PROGRESS');
  }
  if (event === 'SUBMIT' && status === 'IN_PROGRESS') {
    return ok(confirmationLevel === 'TRUST' ? 'APPROVED' : 'SUBMITTED');
  }
  if (event === 'APPROVE' && status === 'SUBMITTED') return ok('APPROVED');
  if (event === 'RETURN' && status === 'SUBMITTED') return ok('RETURNED');
  if (
    event === 'CLOSE_DAY' &&
    (status === 'PENDING' || status === 'IN_PROGRESS' || status === 'RETURNED')
  ) {
    return ok('NOT_DONE');
  }
  return fail(
    new DomainError('INVALID_TRANSITION', `Cannot apply ${event} to an occurrence in ${status}`, {
      status,
      event,
    }),
  );
}

export function closeOccurrenceForDay(status: OccurrenceStatus): OccurrenceStatus {
  return status === 'PENDING' || status === 'IN_PROGRESS' || status === 'RETURNED'
    ? 'NOT_DONE'
    : status;
}

export function creditsPoints(status: OccurrenceStatus, nextStatus: OccurrenceStatus): boolean {
  return status !== 'APPROVED' && nextStatus === 'APPROVED';
}
