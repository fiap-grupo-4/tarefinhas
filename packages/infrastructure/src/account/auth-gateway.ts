import { appError, type AuthGateway, type AuthUser } from '@app/application';
import { ok } from '@app/domain';
import { remoteError } from '../supabase';
import { invalidRecoveryLink, readRecoveryUrl } from './recovery-url';
import { isSignedOut } from './session-errors';
import type { DbClient } from '../supabase';
import { fail } from '@app/domain';

function toAuthUser(user: { id: string; email?: string; is_anonymous?: boolean }): AuthUser {
  return { id: user.id, email: user.email, isAnonymous: user.is_anonymous ?? false };
}

export class SupabaseAuthGateway implements AuthGateway {
  constructor(private readonly supabase: DbClient) {}

  async signUp(input: { email: string; password: string }) {
    const { data, error } = await this.supabase.auth.signUp(input);
    if (error || !data.user) return fail(remoteError(error));
    return ok(toAuthUser(data.user));
  }

  async signIn(input: { email: string; password: string }) {
    const { data, error } = await this.supabase.auth.signInWithPassword(input);
    if (error || !data.user) return fail(remoteError(error));
    return ok(toAuthUser(data.user));
  }

  async signInAnonymously() {
    const { data, error } = await this.supabase.auth.signInAnonymously();
    if (error || !data.user) return fail(remoteError(error));
    return ok(toAuthUser(data.user));
  }

  async signOut() {
    const { error } = await this.supabase.auth.signOut();
    return error ? fail(remoteError(error)) : ok(undefined);
  }

  async requestPasswordReset(email: string, redirectTo?: string) {
    const { error } = await this.supabase.auth.resetPasswordForEmail(
      email,
      redirectTo ? { redirectTo } : {},
    );
    return error ? fail(remoteError(error)) : ok(undefined);
  }

  async updatePassword(password: string) {
    const { error } = await this.supabase.auth.updateUser({ password });
    if (!error) return ok(undefined);
    // Without a session the client fails locally, with no error code.
    return fail(
      error.name === 'AuthSessionMissingError'
        ? appError('UNAUTHORIZED', error.message)
        : remoteError(error),
    );
  }

  async sessionFromRecoveryUrl(url: string) {
    const tokens = readRecoveryUrl(url);
    if (!tokens.success) return tokens;
    const { data, error } = await this.supabase.auth.setSession(tokens.data);
    if (error?.name === 'AuthRetryableFetchError') return fail(remoteError(error));
    if (error || !data.user) return invalidRecoveryLink();
    return ok(toAuthUser(data.user));
  }

  async currentUser() {
    const { data, error } = await this.supabase.auth.getUser();
    if (error && !isSignedOut(error)) return fail(remoteError(error));
    return ok(data.user ? toAuthUser(data.user) : undefined);
  }
}
