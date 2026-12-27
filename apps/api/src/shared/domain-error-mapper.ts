import { DomainError, type DomainErrorCode } from '@app/domain';
import { ApiError } from './http-error';

const statusByCode: Record<DomainErrorCode, number> = {
  INVALID_POINTS: 400,
  INVALID_PERIOD: 400,
  INVALID_RECURRENCE: 400,
  INVALID_TASK: 400,
  INVALID_FAMILY: 400,
  INVALID_GUARDIAN: 400,
  INVALID_CHILD: 400,
  INVALID_REWARD: 400,
  INVALID_SCHOOL_EVENT: 400,
  INVALID_PREFERENCES: 400,
  INVALID_DIGEST_TIME: 400,
  INVALID_CHOICE_GROUP: 400,
  INVALID_CHOICE: 400,
  INVALID_ORDER: 400,
  INVALID_LEDGER_ENTRY: 400,
  RETURN_MESSAGE_REQUIRED: 400,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  INVALID_TRANSITION: 409,
  OCCURRENCE_ALREADY_APPROVED: 409,
  INVITE_ALREADY_USED: 409,
  INVITE_CANCELLED: 409,
  HELP_REQUEST_ALREADY_OPEN: 409,
  HELP_REQUEST_CLOSED: 409,
  CHOICE_LOCKED: 409,
  INVALID_REDEMPTION_TRANSITION: 409,
  REWARD_ARCHIVED: 409,
  INVALID_PIN: 422,
  LAST_GUARDIAN: 422,
  INVITE_EXPIRED: 422,
  PAIRING_CODE_INVALID: 422,
  PAIRING_CODE_EXPIRED: 422,
  EVIDENCE_REQUIRED: 422,
  STEPS_INCOMPLETE: 422,
  STEP_OUT_OF_ORDER: 422,
  INSUFFICIENT_BALANCE: 422,
  HELP_NOT_ALLOWED: 422,
  PIN_ATTEMPTS_EXCEEDED: 429,
};

export function httpStatusForDomainError(code: DomainErrorCode): number {
  return statusByCode[code];
}

export function toApiError(error: DomainError): ApiError {
  return new ApiError(
    httpStatusForDomainError(error.code),
    error.code,
    error.message,
    error.details,
  );
}

export function isDomainError(error: unknown): error is DomainError {
  return error instanceof DomainError;
}
