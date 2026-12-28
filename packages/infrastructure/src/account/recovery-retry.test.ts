import { afterEach, describe, expect, it, vi } from 'vitest';
import { createSupabaseClient } from '../supabase';
import { SupabaseAuthGateway } from './auth-gateway';
import { createMemoryStorage } from './device-stores';

afterEach(() => vi.unstubAllGlobals());

describe('A recovery exchange lost to the network, with the real auth client', () => {
  it('cannot be tried again, and says so both times', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetch);
    const auth = new SupabaseAuthGateway(
      createSupabaseClient({
        url: 'http://supabase.invalid',
        publishableKey: 'sb_publishable_test',
        storage: createMemoryStorage(),
      }),
    );
    expect((await auth.requestPasswordReset('ana@demo.dev')).success).toBe(true);
    fetch.mockRejectedValue(new TypeError('fetch failed'));
    const url = 'http://localhost:3000/reset-password?code=abc';

    expect(await auth.sessionFromRecoveryUrl(url)).toMatchObject({
      success: false,
      error: { code: 'RECOVERY_LINK_INTERRUPTED' },
    });
    // The client dropped the verifier, so the same link now looks like somebody else's.
    expect(await auth.sessionFromRecoveryUrl(url)).toMatchObject({
      success: false,
      error: { code: 'RECOVERY_LINK_OTHER_DEVICE' },
    });
  });
});
