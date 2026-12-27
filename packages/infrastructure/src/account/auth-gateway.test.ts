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
