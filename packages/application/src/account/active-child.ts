import { fail, ok } from '@app/domain';
import { appError, type AppResult } from '../shared';
import type { ActiveChildStore } from './ports';

export const storageFailed = () =>
  fail(appError('STORAGE_ERROR', 'Could not use the storage of this device'));

/**
 * The child whose mode applies to the current session (RN-07): the one marked by the family the
 * session is a guardian of. `familyOfSession` answers `undefined` for anyone who is not a guardian
 * and fails when it cannot tell, which then fails here too: never guess "no child mode".
 */
export async function resolveActiveChild(deps: {
  activeChild: ActiveChildStore;
  familyOfSession: () => Promise<AppResult<string | undefined>>;
}): Promise<AppResult<string | undefined>> {
  let marked: Record<string, string>;
  try {
    marked = await deps.activeChild.all();
  } catch {
    return storageFailed();
  }
  if (Object.keys(marked).length === 0) return ok(undefined);
  const family = await deps.familyOfSession();
  if (!family.success) return family;
  return ok(family.data ? marked[family.data] : undefined);
}
