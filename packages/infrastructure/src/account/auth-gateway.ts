import { appError, type AppResult, type AuthGateway, type AuthUser } from '@app/application';
import { ok } from '@app/domain';
import { remoteError } from '../supabase';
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

interface VerifierStorage {
  storageKey: string;
  storage: {
    getItem(key: string): string | null | Promise<string | null>;
    setItem(key: string, value: string): void | Promise<void>;
  };
}

export class SupabaseAuthGateway implements AuthGateway {
  private starting: Promise<unknown> = Promise.resolve();
  private exchanging: { code: string; result: Promise<AppResult<AuthUser>> } | undefined;

  constructor(private readonly supabase: DbClient) {}

  // auth-js 2.120.0 overwrites the pending PKCE verifier before calling the server and removes it
  // when the call fails, which would kill a link already e-mailed. These fields are internal to the
  // client, so recovery-retry.test.ts runs against the real one. Calls are serialised so that one
  // request cannot put back a verifier older than the one another has just stored.
  private keepingVerifier<T extends { error: unknown }>(request: () => Promise<T>): Promise<T> {
    const run = async () => {
      const { storage, storageKey } = this.supabase.auth as unknown as Partial<VerifierStorage>;
      const key = `${storageKey}-code-verifier`;
      const previous = await storage?.getItem(key);
      const restore = async () => {
        if (previous != null) await storage?.setItem(key, previous);
      };
      try {
        const result = await request();
        if (result.error) await restore();
        return result;
      } catch (cause) {
        await restore();
        throw cause;
      }
    };
    const result = this.starting.then(run, run);
    this.starting = result.catch(() => undefined);
    return result;
  }

  async signUp(input: { email: string; password: string }) {
    const { data, error } = await this.keepingVerifier(() => this.supabase.auth.signUp(input));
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
    try {
      const { error } = await this.supabase.auth.signOut(
        options?.localOnly ? { scope: 'local' } : undefined,
      );
      return error ? fail(remoteError(error)) : ok(undefined);
    } catch (cause) {
      return fail(appError('REMOTE_ERROR', 'Could not sign out', { cause: String(cause) }));
    }
  }

  async requestPasswordReset(email: string, redirectTo?: string) {
    const { error } = await this.keepingVerifier(() =>
      this.supabase.auth.resetPasswordForEmail(email, redirectTo ? { redirectTo } : {}),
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
