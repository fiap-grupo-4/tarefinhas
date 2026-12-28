export const domainErrorCodes = [
  'INVALID_POINTS',
  'INVALID_PERIOD',
  'INVALID_RECURRENCE',
  'INVALID_TASK',
  'INVALID_TRANSITION',
  'INVALID_FAMILY',
  'INVALID_GUARDIAN',
  'INVALID_CHILD',
  'INVALID_PIN',
  'PIN_ATTEMPTS_EXCEEDED',
  'LAST_GUARDIAN',
  'INVITE_EXPIRED',
  'INVITE_ALREADY_USED',
  'INVITE_CANCELLED',
  'PAIRING_CODE_INVALID',
  'PAIRING_CODE_EXPIRED',
  'EVIDENCE_REQUIRED',
  'STEPS_INCOMPLETE',
  'STEP_OUT_OF_ORDER',
  'RETURN_MESSAGE_REQUIRED',
  'OCCURRENCE_ALREADY_APPROVED',
  'INSUFFICIENT_BALANCE',
  'INVALID_LEDGER_ENTRY',
  'HELP_REQUEST_ALREADY_OPEN',
  'HELP_NOT_ALLOWED',
  'HELP_REQUEST_CLOSED',
  'CHOICE_LOCKED',
  'INVALID_CHOICE_GROUP',
  'INVALID_CHOICE',
  'INVALID_ORDER',
  'INVALID_REWARD',
  'REWARD_ARCHIVED',
  'INVALID_REDEMPTION_TRANSITION',
  'INVALID_SCHOOL_EVENT',
  'INVALID_PREFERENCES',
  'INVALID_DIGEST_TIME',
  'NOT_FOUND',
  'FORBIDDEN',
] as const;

export type DomainErrorCode = (typeof domainErrorCodes)[number];

export class DomainError extends Error {
  constructor(
    public readonly code: DomainErrorCode,
    message: string,
    public readonly details: unknown = undefined,
  ) {
    super(message);
    this.name = 'DomainError';
  }
}
