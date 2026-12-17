import { DomainError, fail, ok, type Result } from '../shared';

export function ensureGuardianCanLeave(guardianCount: number): Result<void, DomainError> {
  return guardianCount > 1
    ? ok(undefined)
    : fail(
        new DomainError(
          'LAST_GUARDIAN',
          'The last guardian cannot leave without deleting the family',
        ),
      );
}
