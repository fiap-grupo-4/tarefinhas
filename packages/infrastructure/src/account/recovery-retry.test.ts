import { afterEach, describe, expect, it, vi } from 'vitest';
import { createSupabaseClient } from '../supabase';
import { SupabaseAuthGateway } from './auth-gateway';
import { createMemoryStorage, type KeyValueStorage } from './device-stores';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const EMAIL = 'ana@demo.dev';
const LINK = 'http://localhost:3000/reset-password?code=abc';

/** The real auth client over a fake server. Each call to `open` is the same browser reloaded. */
function browser(storage: KeyValueStorage = createMemoryStorage()) {
  const sent: { url: string; body: Record<string, string> }[] = [];
  const fetch = vi.fn(async (url: unknown, init?: { body?: string }) => {
    sent.push({ url: String(url), body: JSON.parse(init?.body ?? '{}') as Record<string, string> });
    return new Response('{}', { status: 200 });
  });
  vi.stubGlobal('fetch', fetch);
  const open = () =>
    new SupabaseAuthGateway(
      createSupabaseClient({
        url: 'http://supabase.invalid',
        publishableKey: 'sb_publishable_test',
        storage,
      }),
      storage,
    );
  const requests = () => sent.filter(({ url }) => url.includes('/recover'));
  return { fetch, sent, open, requests };
}

describe('A recovery exchange lost to the network, with the real auth client', () => {
  it('cannot be tried again, and says so both times', async () => {
    const { open, fetch } = browser();
    const auth = open();
    expect((await auth.requestPasswordReset(EMAIL)).success).toBe(true);
    fetch.mockRejectedValue(new TypeError('fetch failed'));

    expect(await auth.sessionFromRecoveryUrl(LINK)).toMatchObject({
      success: false,
      error: { code: 'RECOVERY_LINK_INTERRUPTED' },
    });
    // The client dropped the verifier, so the same link now looks like somebody else's.
    expect(await auth.sessionFromRecoveryUrl(LINK)).toMatchObject({
      success: false,
      error: { code: 'RECOVERY_LINK_OTHER_DEVICE' },
    });
  });
});

const rateLimited = { success: false, error: { code: 'RATE_LIMITED' } };

describe('A second recovery request, with the real auth client', () => {
  it('is refused on the device, so the link already sent keeps its verifier', async () => {
    const { open, sent, requests } = browser();
    const auth = open();
    expect((await auth.requestPasswordReset(EMAIL)).success).toBe(true);
    expect(await auth.requestPasswordReset(` ${EMAIL.toUpperCase()} `)).toMatchObject(rateLimited);
    expect(await open().requestPasswordReset(EMAIL)).toMatchObject(rateLimited);
    // The server would tie the link to the second request, even when it refuses it.
    expect(requests()).toHaveLength(1);

    await auth.sessionFromRecoveryUrl(LINK);
    const exchange = sent.at(-1)?.body;
    expect(exchange?.auth_code).toBe('abc');
    expect(await challengeOf(exchange?.code_verifier ?? '')).toBe(
      requests()[0]?.body.code_challenge,
    );
  });

  it('shares the request already on its way (double tap)', async () => {
    const { open, requests } = browser();
    const auth = open();
    const results = await Promise.all([
      auth.requestPasswordReset(EMAIL),
      auth.requestPasswordReset(EMAIL),
    ]);
    expect(results.map((result) => result.success)).toEqual([true, true]);
    expect(requests()).toHaveLength(1);
  });

  it('goes through after a minute', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const { open, requests } = browser();
    await open().requestPasswordReset(EMAIL);
    vi.setSystemTime(Date.now() + 59_000);
    expect(await open().requestPasswordReset(EMAIL)).toMatchObject(rateLimited);
    vi.setSystemTime(Date.now() + 1_000);
    expect((await open().requestPasswordReset(EMAIL)).success).toBe(true);
    expect(requests()).toHaveLength(2);
  });

  it('goes through for another address, after a typo', async () => {
    const { open } = browser();
    await open().requestPasswordReset('anna@demo.dev');
    expect((await open().requestPasswordReset(EMAIL)).success).toBe(true);
  });

  it('goes through when the first one failed', async () => {
    const { open, fetch } = browser();
    fetch.mockRejectedValueOnce(new TypeError('fetch failed'));
    expect((await open().requestPasswordReset(EMAIL)).success).toBe(false);
    expect((await open().requestPasswordReset(EMAIL)).success).toBe(true);
  });

  it('goes through once the link was tried, since that spends it', async () => {
    const { open, fetch } = browser();
    await open().requestPasswordReset(EMAIL);
    fetch.mockRejectedValueOnce(new TypeError('fetch failed'));
    expect(await open().sessionFromRecoveryUrl(LINK)).toMatchObject({
      error: { code: 'RECOVERY_LINK_INTERRUPTED' },
    });
    expect((await open().requestPasswordReset(EMAIL)).success).toBe(true);
  });

  it('goes through when the note on the device is unreadable', async () => {
    const storage = createMemoryStorage();
    await storage.setItem('tarefinhas.recoveryRequests', 'not json');
    expect((await browser(storage).open().requestPasswordReset(EMAIL)).success).toBe(true);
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
