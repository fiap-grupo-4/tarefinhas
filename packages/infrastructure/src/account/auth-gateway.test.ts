import { describe, expect, it, vi } from 'vitest';
import type { DbClient } from '../supabase';
import { SupabaseAuthGateway } from './auth-gateway';
import { createMemoryStorage } from './device-stores';

function gateway(auth: Record<string, unknown>) {
  return new SupabaseAuthGateway({ auth } as unknown as DbClient, createMemoryStorage());
}

describe('SupabaseAuthGateway password recovery', () => {
  it('forwards the redirect URL when there is one', async () => {
    const reset = vi.fn().mockResolvedValue({ error: null });
    const auth = gateway({ resetPasswordForEmail: reset });
    await auth.requestPasswordReset('ana@demo.dev', 'https://app.example.com/reset');
    await auth.requestPasswordReset('bia@demo.dev');
    expect(reset.mock.calls).toEqual([
      ['ana@demo.dev', { redirectTo: 'https://app.example.com/reset' }],
      ['bia@demo.dev', {}],
    ]);
  });

  it('updates the password and surfaces the server refusal', async () => {
    const updateUser = vi.fn().mockResolvedValueOnce({ error: null });
    updateUser.mockResolvedValueOnce({ error: { code: 'same_password', message: 'same' } });
    const auth = gateway({ updateUser });
    expect(await auth.updatePassword('brand-new-pass')).toEqual({
      success: true,
      data: undefined,
    });
    expect(updateUser).toHaveBeenCalledWith({ password: 'brand-new-pass' });
    expect(await auth.updatePassword('brand-new-pass')).toMatchObject({
      success: false,
      error: { code: 'SAME_PASSWORD' },
    });
  });
});

describe('SupabaseAuthGateway recovery link', () => {
  const page = 'http://localhost:3000/reset-password';
  const user = { id: 'user-1', email: 'ana@demo.dev' };
  const exchanged = { data: { user, redirectType: 'recovery' }, error: null };
  const failure = (error: { name: string; code?: string; status?: number }) => ({
    data: { user: null },
    error: { message: 'x', ...error },
  });

  it('exchanges the code of the link, once even when asked twice at a time', async () => {
    const exchangeCodeForSession = vi.fn().mockResolvedValue(exchanged);
    const auth = gateway({ exchangeCodeForSession });
    const url = `${page}?code=abc-123`;
    const results = await Promise.all([
      auth.sessionFromRecoveryUrl(url),
      auth.sessionFromRecoveryUrl(url),
    ]);
    expect(exchangeCodeForSession.mock.calls).toEqual([['abc-123']]);
    expect(results).toEqual(
      Array(2).fill({ success: true, data: { ...user, isAnonymous: false } }),
    );
  });

  it.each([
    ['#error=access_denied&error_code=otp_expired&error_description=x', 'RECOVERY_LINK_EXPIRED'],
    ['?error=access_denied&error_code=otp_expired', 'RECOVERY_LINK_EXPIRED'],
    ['?code=abc&error=server_error', 'RECOVERY_LINK_INVALID'],
    ['#access_token=a.b.c&refresh_token=r1&type=recovery', 'RECOVERY_LINK_INVALID'],
    ['?code=%E0%A4%A', 'RECOVERY_LINK_INVALID'],
    ['', 'RECOVERY_LINK_INVALID'],
  ])('refuses %s without touching the session', async (suffix, code) => {
    const exchangeCodeForSession = vi.fn();
    const result = await gateway({ exchangeCodeForSession }).sessionFromRecoveryUrl(page + suffix);
    expect(result).toMatchObject({ success: false, error: { code } });
    expect(exchangeCodeForSession).not.toHaveBeenCalled();
  });

  it.each([
    [{ name: 'AuthPKCECodeVerifierMissingError' }, 'RECOVERY_LINK_OTHER_DEVICE'],
    [{ name: 'AuthApiError', code: 'bad_code_verifier' }, 'RECOVERY_LINK_OTHER_DEVICE'],
    [{ name: 'AuthApiError', code: 'flow_state_not_found' }, 'RECOVERY_LINK_EXPIRED'],
    [{ name: 'AuthApiError', code: 'flow_state_expired' }, 'RECOVERY_LINK_EXPIRED'],
    [{ name: 'AuthApiError', code: 'validation_failed' }, 'RECOVERY_LINK_INVALID'],
    [{ name: 'AuthRetryableFetchError' }, 'RECOVERY_LINK_INTERRUPTED'],
    [{ name: 'AuthApiError', status: 500 }, 'RECOVERY_LINK_INTERRUPTED'],
    [{ name: 'AuthApiError', status: 429 }, 'RECOVERY_LINK_INTERRUPTED'],
  ])('maps %o to %s', async (error, code) => {
    const exchangeCodeForSession = vi.fn().mockResolvedValue(failure(error));
    const result = await gateway({ exchangeCodeForSession }).sessionFromRecoveryUrl(
      `${page}?code=abc`,
    );
    expect(result).toMatchObject({ success: false, error: { code } });
  });

  it('asks for a new link when the exchange throws', async () => {
    const exchangeCodeForSession = vi.fn().mockRejectedValue(new Error('storage unavailable'));
    const result = await gateway({ exchangeCodeForSession }).sessionFromRecoveryUrl(
      `${page}?code=abc`,
    );
    expect(result).toMatchObject({ success: false, error: { code: 'RECOVERY_LINK_INTERRUPTED' } });
  });

  it('refuses a code that did not come from a recovery request', async () => {
    const exchangeCodeForSession = vi
      .fn()
      .mockResolvedValue({ data: { user, redirectType: null }, error: null });
    const signOut = vi.fn().mockResolvedValue({ error: null });
    const result = await gateway({ exchangeCodeForSession, signOut }).sessionFromRecoveryUrl(
      `${page}?code=abc`,
    );
    expect(result).toMatchObject({ success: false, error: { code: 'RECOVERY_LINK_INVALID' } });
    expect(signOut).toHaveBeenCalledWith({ scope: 'local' });
  });
});

describe('SupabaseAuthGateway sign out', () => {
  it('can drop only the session of this device and never rejects', async () => {
    const signOut = vi.fn().mockResolvedValueOnce({ error: null });
    signOut.mockRejectedValueOnce(new Error('storage unavailable'));
    const auth = gateway({ signOut });
    await auth.signOut({ localOnly: true });
    expect(signOut).toHaveBeenCalledWith({ scope: 'local' });
    expect(await auth.signOut()).toMatchObject({ success: false });
  });
});
