import { DomainError, fail, ok, type Result } from '../shared';
import type { ConfirmationLevel, Occurrence, OccurrenceStatus } from '../tasks';

export interface SubmissionOutcome {
  status: Extract<OccurrenceStatus, 'APPROVED' | 'SUBMITTED'>;
  creditsNow: boolean;
}

export interface ConfirmationStrategy {
  readonly level: ConfirmationLevel;
  submit(
    occurrence: Pick<Occurrence, 'status' | 'evidencePath'>,
  ): Result<SubmissionOutcome, DomainError>;
}

function ensureInProgress(status: OccurrenceStatus): Result<void, DomainError> {
  return status === 'IN_PROGRESS'
    ? ok(undefined)
    : fail(
        new DomainError('INVALID_TRANSITION', `Cannot apply SUBMIT to an occurrence in ${status}`, {
          status,
          event: 'SUBMIT',
        }),
      );
}

const trustStrategy: ConfirmationStrategy = {
  level: 'TRUST',
  submit(occurrence) {
    const valid = ensureInProgress(occurrence.status);
    return valid.success ? ok({ status: 'APPROVED', creditsNow: true }) : valid;
  },
};

const guardianStrategy: ConfirmationStrategy = {
  level: 'GUARDIAN',
  submit(occurrence) {
    const valid = ensureInProgress(occurrence.status);
    return valid.success ? ok({ status: 'SUBMITTED', creditsNow: false }) : valid;
  },
};

const evidenceStrategy: ConfirmationStrategy = {
  level: 'EVIDENCE',
  submit(occurrence) {
    const valid = ensureInProgress(occurrence.status);
    if (!valid.success) return valid;
    if (!occurrence.evidencePath) {
      return fail(new DomainError('EVIDENCE_REQUIRED', 'A photo is required to submit this task'));
    }
    return ok({ status: 'SUBMITTED', creditsNow: false });
  },
};

const strategies: Record<ConfirmationLevel, ConfirmationStrategy> = {
  TRUST: trustStrategy,
  GUARDIAN: guardianStrategy,
  EVIDENCE: evidenceStrategy,
};

export function confirmationStrategyFor(level: ConfirmationLevel): ConfirmationStrategy {
  return strategies[level];
}
