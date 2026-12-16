import type { AuthGateway, AuthUser } from '@app/application';
import { ok } from '@app/domain';
import { remoteError } from '../supabase';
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
    await this.supabase.auth.signOut();
  }

  async requestPasswordReset(email: string) {
    const { error } = await this.supabase.auth.resetPasswordForEmail(email);
    return error ? fail(remoteError(error)) : ok(undefined);
  }

  async currentUser() {
    const { data } = await this.supabase.auth.getUser();
    return data.user ? toAuthUser(data.user) : undefined;
  }
}
