import { fail, type DomainError, type Result } from '@app/domain';

export interface AppError {
  code: string;
  message: string;
  details?: unknown;
}

export type AppResult<T> = Result<T, AppError>;

export function appError(code: string, message: string, details?: unknown): AppError {
  return details === undefined ? { code, message } : { code, message, details };
}

export function fromDomain<T>(result: Result<T, DomainError>): AppResult<T> {
  return result.success
    ? result
    : fail(appError(result.error.code, result.error.message, result.error.details));
}
