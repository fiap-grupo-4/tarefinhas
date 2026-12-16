export type DomainErrorCode =
  | 'INVALID_POINTS'
  | 'INVALID_PERIOD'
  | 'INVALID_RECURRENCE'
  | 'INVALID_TASK'
  | 'INVALID_TRANSITION';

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
