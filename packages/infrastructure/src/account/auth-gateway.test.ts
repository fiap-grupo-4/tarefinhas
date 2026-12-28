import { describe, expect, it, vi } from 'vitest';
import type { DbClient } from '../supabase';
import { SupabaseAuthGateway } from './auth-gateway';

function gateway(auth: Record<string, unknown>) {
  return new SupabaseAuthGateway({ auth } as unknown as DbClient);
}

describe('SupabaseAuthGateway password recovery', () => {
  it('forwards the redirect URL when there is one', async () => {
    const reset = vi.fn().mockResolvedValue({ error: null });
    const auth = gateway({ resetPasswordForEmail: reset });
    await auth.requestPasswordReset('ana@demo.dev', 'https://app.example.com/reset');
    await auth.requestPasswordReset('ana@demo.dev');
    expect(reset.mock.calls).toEqual([
      ['ana@demo.dev', { redirectTo: 'https://app.example.com/reset' }],
      ['ana@demo.dev', {}],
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
  const tokens = 'access_token=a.b.c&expires_in=3600&refresh_token=r1&token_type=bearer';
  const link = `http://localhost:3000/reset-password#${tokens}&type=recovery`;
  const user = { id: 'user-1', email: 'ana@demo.dev' };

  it('turns the tokens of the link into a session', async () => {
    const setSession = vi.fn().mockResolvedValue({ data: { user }, error: null });
    const result = await gateway({ setSession }).sessionFromRecoveryUrl(link);
    expect(setSession).toHaveBeenCalledWith({ access_token: 'a.b.c', refresh_token: 'r1' });
    expect(result).toEqual({ success: true, data: { ...user, isAnonymous: false } });
  });

  it.each([
    ['#error=access_denied&error_code=otp_expired&error_description=x', 'RECOVERY_LINK_EXPIRED'],
    ['?error=access_denied&error_code=otp_expired', 'RECOVERY_LINK_EXPIRED'],
    ['#error=server_error', 'RECOVERY_LINK_INVALID'],
    [`#${tokens}&type=magiclink`, 'RECOVERY_LINK_INVALID'],
    ['#type=recovery&access_token=%E0%A4%A', 'RECOVERY_LINK_INVALID'],
    ['', 'RECOVERY_LINK_INVALID'],
  ])('refuses %s without touching the session', async (suffix, code) => {
    const setSession = vi.fn();
    const result = await gateway({ setSession }).sessionFromRecoveryUrl(
      `http://localhost:3000/reset-password${suffix}`,
    );
    expect(result).toMatchObject({ success: false, error: { code } });
    expect(setSession).not.toHaveBeenCalled();
  });

  it('tells a refused token apart from an unreachable server', async () => {
    for (const [name, code] of [
      ['AuthApiError', 'RECOVERY_LINK_INVALID'],
      ['AuthRetryableFetchError', 'REMOTE_ERROR'],
    ]) {
      const setSession = vi
        .fn()
        .mockResolvedValue({ data: { user: null }, error: { name, message: 'x' } });
      expect(await gateway({ setSession }).sessionFromRecoveryUrl(link)).toMatchObject({
        success: false,
        error: { code },
      });
    }
  });
});
