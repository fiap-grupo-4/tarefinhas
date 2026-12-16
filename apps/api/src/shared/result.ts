import type { DomainError, Result } from '@app/domain';
import { toApiError } from './domain-error-mapper';

export function unwrap<T>(result: Result<T, DomainError>): T {
  if (!result.success) throw toApiError(result.error);
  return result.data;
}
