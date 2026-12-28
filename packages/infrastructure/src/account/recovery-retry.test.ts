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

describe('A second recovery request that is refused, with the real auth client', () => {
  it.each([
    [
      'refused',
      () => new Response('{"code":"over_email_send_rate_limit","msg":"x"}', { status: 429 }),
    ],
    ['lost', () => Promise.reject(new TypeError('fetch failed'))],
  ])('leaves the link already sent usable when the request is %s', async (_name, second) => {
    const bodies: Record<string, string>[] = [];
    const fetch = vi.fn(async (_url: unknown, init?: { body?: string }) => {
      bodies.push(JSON.parse(init?.body ?? '{}') as Record<string, string>);
      return new Response('{}', { status: 200 });
    });
    vi.stubGlobal('fetch', fetch);
    const auth = new SupabaseAuthGateway(
      createSupabaseClient({
        url: 'http://supabase.invalid',
        publishableKey: 'sb_publishable_test',
        storage: createMemoryStorage(),
      }),
    );
    expect((await auth.requestPasswordReset('ana@demo.dev')).success).toBe(true);
    fetch.mockImplementationOnce(async () => second());
    expect((await auth.requestPasswordReset('ana@demo.dev')).success).toBe(false);

    await auth.sessionFromRecoveryUrl('http://localhost:3000/reset-password?code=abc');

    // The exchange reaches the server, with the verifier of the first request.
    const exchange = bodies.at(-1);
    expect(exchange?.auth_code).toBe('abc');
    expect(await challengeOf(exchange?.code_verifier ?? '')).toBe(bodies[0]?.code_challenge);
  });
});

async function challengeOf(verifier: string): Promise<string> {
  const { subtle } = (
    globalThis as unknown as {
      crypto: { subtle: { digest(name: string, data: Uint8Array): Promise<ArrayBuffer> } };
    }
  ).crypto;
  const digest = await subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}
