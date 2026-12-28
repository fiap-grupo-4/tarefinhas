import {
  appError,
  type AppResult,
  type FamilyGateway,
  type GuardianSummary,
} from '@app/application';
import { remoteError } from '../supabase';
import { fail, ok } from '@app/domain';
import type { DbClient } from '../supabase';
import { isSignedOut } from './session-errors';

export class SupabaseFamilyGateway implements FamilyGateway {
  constructor(private readonly supabase: DbClient) {}

  async createFamily(input: { familyName: string; displayName: string }) {
    const { data, error } = await this.supabase.rpc('create_family', {
      p_family_name: input.familyName,
      p_display_name: input.displayName,
    });
    if (error) {
      // create_family raises unique_violation when the account already has a family.
      return fail(
        error.code === '23505'
          ? appError('FAMILY_ALREADY_EXISTS', error.message)
          : remoteError(error),
      );
    }
    return ok({ familyId: data });
  }

  async currentPairedChild() {
    const { data, error } = await this.supabase.rpc('current_child_id');
    if (error) return fail(remoteError(error));
    return ok(data ? { childId: data } : undefined);
  }

  async currentGuardian() {
    const { data: auth, error: authError } = await this.supabase.auth.getUser();
    if (authError && !isSignedOut(authError)) return fail(remoteError(authError));
    if (!auth.user) return ok(undefined);
    const { data, error } = await this.supabase
      .from('guardian')
      .select('id, display_name, family_id')
      .eq('auth_user_id', auth.user.id)
      .maybeSingle();
    if (error) return fail(remoteError(error));
    return ok(
      data
        ? { guardianId: data.id, displayName: data.display_name, familyId: data.family_id }
        : undefined,
    );
  }

  async listGuardians(): Promise<AppResult<GuardianSummary[]>> {
    const [{ data, error }, { data: auth, error: authError }] = await Promise.all([
      this.supabase.from('guardian').select('id, display_name, auth_user_id'),
      this.supabase.auth.getUser(),
    ]);
    if (error) return fail(remoteError(error));
    if (authError) return fail(remoteError(authError));
    return ok(
      (data ?? []).map((guardian) => ({
        id: guardian.id,
        displayName: guardian.display_name,
        isCurrentUser: guardian.auth_user_id === auth.user?.id,
      })),
    );
  }
}
