import { resolveActiveChild, type ActiveChildStore, type AppResult } from '@app/application';
import { fail, ok } from '@app/domain';
import { ActiveChildUnresolved } from '../api-client';
import { remoteError, type DbClient } from '../supabase';
import type { SupabaseFamilyGateway } from './family-gateway';

/**
 * Value of X-Active-Child-Id for the request about to leave. Throws when the family of the session
 * cannot be told, so the request never goes out as an unrestricted guardian by mistake.
 */
export function createActiveChildHeader(deps: {
  supabase: DbClient;
  families: SupabaseFamilyGateway;
  activeChild: ActiveChildStore;
}) {
  // Not remembered between requests: an account changes family by deleting, creating or accepting.
  async function familyOfSession(): Promise<AppResult<string | undefined>> {
    const { data, error } = await deps.supabase.auth.getSession();
    if (error) return fail(remoteError(error));
    const user = data.session?.user;
    if (!user || user.is_anonymous) return ok(undefined);
    return deps.families.familyOfUser(user.id);
  }

  return async () => {
    const childId = await resolveActiveChild({ activeChild: deps.activeChild, familyOfSession });
    if (!childId.success) throw new ActiveChildUnresolved(childId.error);
    return childId.data;
  };
}
