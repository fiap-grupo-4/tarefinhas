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
  // An account never moves between families, so a found family can be remembered.
  const familyByUser = new Map<string, string>();

  async function familyOfSession(): Promise<AppResult<string | undefined>> {
    const { data, error } = await deps.supabase.auth.getSession();
    if (error) return fail(remoteError(error));
    const user = data.session?.user;
    if (!user || user.is_anonymous) return ok(undefined);
    const known = familyByUser.get(user.id);
    if (known) return ok(known);
    const found = await deps.families.familyOfUser(user.id);
    if (found.success && found.data) familyByUser.set(user.id, found.data);
    return found;
  }

  return async () => {
    const childId = await resolveActiveChild({ activeChild: deps.activeChild, familyOfSession });
    if (!childId.success) throw new ActiveChildUnresolved(childId.error);
    return childId.data;
  };
}
