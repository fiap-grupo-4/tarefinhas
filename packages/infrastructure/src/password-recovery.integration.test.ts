import { describe, expect, it } from 'vitest';
import { createMemoryStorage, SupabaseAuthGateway, type KeyValueStorage } from './account';
import { createSupabaseClient } from './supabase';

declare const process: { env: Record<string, string | undefined> };

// The local mail catcher receives every email of the local stack.
const MAILBOX = 'http://127.0.0.1:54324/api/v1';
const REDIRECT_TO = 'http://localhost:3000/reset-password';

// Each call is a fresh client. Passing the same storage is the same browser after a reload.
function gateway(storage: KeyValueStorage = createMemoryStorage()) {
  return new SupabaseAuthGateway(
    createSupabaseClient({
      url: process.env.SUPABASE_URL as string,
      publishableKey: process.env.SUPABASE_PUBLISHABLE_KEY as string,
      storage,
    }),
    storage,
  );
}

async function recoveryLinkFor(email: string): Promise<string> {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const found = (await (
      await fetch(`${MAILBOX}/search?query=${encodeURIComponent(`to:${email}`)}`)
    ).json()) as { messages: { ID: string }[] };
    const id = found.messages[0]?.ID;
    if (id) {
      const message = (await (await fetch(`${MAILBOX}/message/${id}`)).json()) as { HTML: string };
      const href = /href="([^"]*\/auth\/v1\/verify[^"]*)"/.exec(message.HTML)?.[1];
      if (href) return href.replaceAll('&amp;', '&');
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error('The recovery email did not arrive');
}

/** What the browser ends up on after clicking the link. */
async function follow(link: string): Promise<string> {
  const response = await fetch(link, { redirect: 'manual' });
  return response.headers.get('location') ?? '';
}

async function signUpAccount(): Promise<string> {
  const email = `recovery-${Date.now()}-${Math.floor(Math.random() * 1e6)}@test.dev`;
  const signedUp = await gateway().signUp({ email, password: 'first-password' });
  expect(signedUp.success).toBe(true);
  return email;
}

async function requestRecovery(storage: KeyValueStorage) {
  const email = await signUpAccount();
  expect((await gateway(storage).requestPasswordReset(email, REDIRECT_TO)).success).toBe(true);
  const link = await recoveryLinkFor(email);
  return { email, link, landed: await follow(link) };
}

describe('Password recovery against the local stack', () => {
  it('signs in from the emailed link once and changes the password', async () => {
    const browser = createMemoryStorage();
    const { email, link, landed } = await requestRecovery(browser);
    expect(landed.startsWith(`${REDIRECT_TO}?code=`)).toBe(true);
    expect(landed).not.toContain('access_token');

    const reloaded = gateway(browser);
    // What the app does on load, signed out, must not discard the pending verifier.
    expect(await reloaded.currentUser()).toEqual({ success: true, data: undefined });
    expect(await reloaded.sessionFromRecoveryUrl(landed)).toMatchObject({
      success: true,
      data: { email },
    });
    expect((await reloaded.updatePassword('second-password')).success).toBe(true);
    expect((await gateway().signIn({ email, password: 'second-password' })).success).toBe(true);

    expect(await gateway(browser).sessionFromRecoveryUrl(await follow(link))).toMatchObject({
      success: false,
      error: { code: 'RECOVERY_LINK_EXPIRED' },
    });
  });

  it('keeps the first link usable when a second request is rate limited', async () => {
    const browser = createMemoryStorage();
    const email = await signUpAccount();
    const requester = gateway(browser);
    // Back to back: the local limit is one email per second, so nothing slow goes in between.
    const first = await requester.requestPasswordReset(email, REDIRECT_TO);
    const second = await requester.requestPasswordReset(email, REDIRECT_TO);
    expect(first.success).toBe(true);
    expect(second).toMatchObject({ success: false, error: { code: 'RATE_LIMITED' } });
    const landed = await follow(await recoveryLinkFor(email));
    expect(await gateway(browser).sessionFromRecoveryUrl(landed)).toMatchObject({
      success: true,
      data: { email },
    });
  });

  it('cannot be opened elsewhere and leaves the session there alone', async () => {
    const { landed } = await requestRecovery(createMemoryStorage());
    const victim = gateway();
    const email = `victim-${Date.now()}@test.dev`;
    expect((await victim.signUp({ email, password: 'victim-password' })).success).toBe(true);

    expect(await victim.sessionFromRecoveryUrl(landed)).toMatchObject({
      success: false,
      error: { code: 'RECOVERY_LINK_OTHER_DEVICE' },
    });
    // Also with a recovery of the own pending, whose verifier does not match.
    await victim.requestPasswordReset(email, REDIRECT_TO);
    expect(await victim.sessionFromRecoveryUrl(landed)).toMatchObject({
      success: false,
      error: { code: 'RECOVERY_LINK_OTHER_DEVICE' },
    });
    expect(await victim.currentUser()).toMatchObject({ success: true, data: { email } });
  });

  it('keeps anonymous sign-in working', async () => {
    const auth = gateway();
    expect(await auth.signInAnonymously()).toMatchObject({
      success: true,
      data: { isAnonymous: true },
    });
  });
});
