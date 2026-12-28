import { describe, expect, it } from 'vitest';
import { SupabaseAuthGateway } from './account';
import { createSupabaseClient } from './supabase';

declare const process: { env: Record<string, string | undefined> };

// The local mail catcher receives every email of the local stack.
const MAILBOX = 'http://127.0.0.1:54324/api/v1';
const REDIRECT_TO = 'http://localhost:3000/reset-password';

function gateway() {
  return new SupabaseAuthGateway(
    createSupabaseClient({
      url: process.env.SUPABASE_URL as string,
      publishableKey: process.env.SUPABASE_PUBLISHABLE_KEY as string,
      persistSession: false,
    }),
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

describe('Password recovery against the local stack', () => {
  it('signs in from the emailed link once and changes the password', async () => {
    const email = `recovery-${Date.now()}@test.dev`;
    const signedUp = await gateway().signUp({ email, password: 'first-password' });
    expect(signedUp.success).toBe(true);
    expect((await gateway().requestPasswordReset(email, REDIRECT_TO)).success).toBe(true);

    const link = await recoveryLinkFor(email);
    const landed = await follow(link);
    expect(landed.startsWith(`${REDIRECT_TO}#`)).toBe(true);

    const browser = gateway();
    expect(await browser.sessionFromRecoveryUrl(landed)).toMatchObject({
      success: true,
      data: { email },
    });
    expect((await browser.updatePassword('second-password')).success).toBe(true);
    expect((await gateway().signIn({ email, password: 'second-password' })).success).toBe(true);

    expect(await gateway().sessionFromRecoveryUrl(await follow(link))).toMatchObject({
      success: false,
      error: { code: 'RECOVERY_LINK_EXPIRED' },
    });
  });
});
