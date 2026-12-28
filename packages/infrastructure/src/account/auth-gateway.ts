import { appError, type AppResult, type AuthGateway, type AuthUser } from '@app/application';
import { ok } from '@app/domain';
import { remoteError } from '../supabase';
import type { KeyValueStorage } from './device-stores';
import { normalizeEmail, RecentRecoveryRequests } from './recovery-requests';
import { invalidRecoveryLink, readRecoveryUrl } from './recovery-url';
import { isSignedOut } from './session-errors';
import type { DbClient } from '../supabase';
import { fail } from '@app/domain';

function toAuthUser(user: { id: string; email?: string; is_anonymous?: boolean }): AuthUser {
  return { id: user.id, email: user.email, isAnonymous: user.is_anonymous ?? false };
}

// The client drops the verifier when an exchange fails for any reason, so the link is spent: these
// failures must not suggest trying again.
const interruptedRecovery = (message: string) =>
  fail(appError('RECOVERY_LINK_INTERRUPTED', message));

function exchangeFailure(error: {
  name: string;
  code?: string | undefined;
  status?: number | undefined;
  message: string;
}) {
  const status = error.status ?? 0;
  if (error.name === 'AuthRetryableFetchError' || status === 429 || status >= 500) {
    return interruptedRecovery(error.message);
  }
  // No verifier here, or not the one the code was issued for: another device asked for it, or the
  // code was already tried.
  if (error.name === 'AuthPKCECodeVerifierMissingError' || error.code === 'bad_code_verifier') {
    return fail(appError('RECOVERY_LINK_OTHER_DEVICE', error.message));
  }
  if (error.code === 'flow_state_not_found' || error.code === 'flow_state_expired') {
    return fail(appError('RECOVERY_LINK_EXPIRED', error.message));
  }
  return invalidRecoveryLink();
}

export class SupabaseAuthGateway implements AuthGateway {
  private readonly recentRequests: RecentRecoveryRequests;
  private readonly requesting = new Map<string, Promise<AppResult<void>>>();
  private exchanging: { code: string; result: Promise<AppResult<AuthUser>> } | undefined;

  constructor(
    private readonly supabase: DbClient,
    storage: KeyValueStorage,
  ) {
    this.recentRequests = new RecentRecoveryRequests(storage);
  }

  async signUp(input: { email: string; password: string }) {
    // Signing up replaces the pending verifier, so a link sent before no longer works.
    await this.recentRequests.clear();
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

  async signOut(options?: { localOnly?: boolean }) {
    await this.recentRequests.clear();
    try {
      const { error } = await this.supabase.auth.signOut(
        options?.localOnly ? { scope: 'local' } : undefined,
      );
      return error ? fail(remoteError(error)) : ok(undefined);
    } catch (cause) {
      return fail(appError('REMOTE_ERROR', 'Could not sign out', { cause: String(cause) }));
    }
  }

  // Asking again breaks the link already sent, even when the server refuses the second request: the
  // server ties the link to the last request and the client drops its verifier. So a repeated
  // request stops here, and a double tap shares the one on its way.
  requestPasswordReset(email: string, redirectTo?: string): Promise<AppResult<void>> {
    const key = normalizeEmail(email);
    const pending = this.requesting.get(key);
    if (pending) return pending;
    const result = this.sendPasswordReset(email, redirectTo).finally(() =>
      this.requesting.delete(key),
    );
    this.requesting.set(key, result);
    return result;
  }

  private async sendPasswordReset(email: string, redirectTo?: string): Promise<AppResult<void>> {
    if (await this.recentRequests.includes(email)) {
      return fail(appError('RATE_LIMITED', 'A recovery link was requested less than a minute ago'));
    }
    const { error } = await this.supabase.auth.resetPasswordForEmail(
      email,
      redirectTo ? { redirectTo } : {},
    );
    if (error) return fail(remoteError(error));
    await this.recentRequests.add(email);
    return ok(undefined);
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

  sessionFromRecoveryUrl(url: string): Promise<AppResult<AuthUser>> {
    const code = readRecoveryUrl(url);
    if (!code.success) return Promise.resolve(code);
    // A code works once: concurrent calls (a screen mounting twice) share one exchange.
    if (this.exchanging?.code === code.data) return this.exchanging.result;
    const result = this.exchange(code.data)
      .catch((cause: unknown) => interruptedRecovery(String(cause)))
      .finally(() => {
        this.exchanging = undefined;
      });
    this.exchanging = { code: code.data, result };
    return result;
  }

  private async exchange(code: string): Promise<AppResult<AuthUser>> {
    // Trying a code spends the verifier, whatever the outcome: a new link may be needed right away.
    await this.recentRequests.clear();
    const { data, error } = await this.supabase.auth.exchangeCodeForSession(code);
    if (error) return exchangeFailure(error);
    // Returned by the client, though missing from its public type.
    const { redirectType } = data as { redirectType?: string | null };
    if (redirectType !== 'recovery') {
      await this.supabase.auth.signOut({ scope: 'local' });
      return invalidRecoveryLink();
    }
    return ok(toAuthUser(data.user));
  }

  async currentUser() {
    const { data, error } = await this.supabase.auth.getUser();
    if (error && !isSignedOut(error)) return fail(remoteError(error));
    return ok(data.user ? toAuthUser(data.user) : undefined);
  }
}
