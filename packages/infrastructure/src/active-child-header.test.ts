import { afterEach, describe, expect, it, vi } from 'vitest';
import { createInfrastructure, createMemoryStorage } from './index';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const families: Record<string, string> = { ana: 'family-a', bia: 'family-b' };

/** The real Supabase and API clients over a scripted network. */
function app() {
  const sent: { path: string; child: string | null }[] = [];
  const server = { guardianLookupFails: false };
  const session = (id: string, isAnonymous = false) => ({
    access_token: `token-${id}`,
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    refresh_token: 'refresh',
    user: { id, email: `${id}@demo.dev`, is_anonymous: isAnonymous },
  });
  let current = session('ana');

  vi.stubGlobal('fetch', async (input: string | URL | Request, init?: RequestInit) => {
    const request = new Request(input, init);
    const url = new URL(request.url);
    if (url.hostname === 'api.invalid') {
      sent.push({ path: url.pathname, child: request.headers.get('X-Active-Child-Id') });
      return json(url.pathname === '/invites' ? [] : {});
    }
    if (url.pathname === '/auth/v1/token') {
      const { email } = (await request.json()) as { email: string };
      current = session(email.split('@')[0] as string);
      return json(current);
    }
    if (url.pathname === '/auth/v1/signup') {
      current = session('device', true);
      return json(current);
    }
    if (url.pathname === '/auth/v1/user') return json(current.user);
    if (url.pathname === '/rest/v1/guardian') {
      if (server.guardianLookupFails) return json({ message: 'down', code: 'XX000' }, 500);
      const userId = url.searchParams.get('auth_user_id')?.replace('eq.', '') ?? '';
      const familyId = families[userId];
      return json(familyId ? [{ family_id: familyId }] : []);
    }
    return json({});
  });

  const infrastructure = createInfrastructure({
    supabaseUrl: 'http://supabase.invalid',
    supabasePublishableKey: 'sb_publishable_test',
    apiUrl: 'http://api.invalid',
    storage: createMemoryStorage(),
  });
  const signIn = (name: string) =>
    infrastructure.useCases.account.signIn.execute({
      email: `${name}@demo.dev`,
      password: 'demo1234',
    });
  return { ...infrastructure, sent, server, signIn };
}

afterEach(() => vi.unstubAllGlobals());

describe('X-Active-Child-Id (RN-07)', () => {
  it('is sent only by a guardian of the family that turned child mode on', async () => {
    const { ports, useCases, sent, signIn } = app();
    await ports.activeChild.set('family-a', 'lia');

    for (const name of ['ana', 'bia', 'nobody', 'ana']) {
      await signIn(name);
      await useCases.account.listInvites.execute();
    }

    expect(sent.map((request) => request.child)).toEqual(['lia', null, null, 'lia']);
  });

  it('follows the account when its family changes', async () => {
    const { ports, useCases, sent, signIn } = app();
    await ports.activeChild.set('family-a', 'lia');
    await signIn('ana');
    await useCases.account.listInvites.execute();

    families.ana = 'family-c';
    await useCases.account.listInvites.execute();
    families.ana = 'family-a';

    expect(sent.map((request) => request.child)).toEqual(['lia', null]);
  });

  it('is left out when a device pairs, without erasing the marker', async () => {
    const { ports, useCases, sent, signIn } = app();
    await signIn('ana');
    await ports.activeChild.set('family-a', 'lia');

    await useCases.account.pairDevice.execute({ code: '123456' });

    expect(sent).toEqual([expect.objectContaining({ child: null })]);
    expect(await ports.activeChild.all()).toEqual({ 'family-a': 'lia' });
  });

  it('holds the request back when the family cannot be determined', async () => {
    const { ports, useCases, sent, server, signIn } = app();
    await signIn('ana');
    await ports.activeChild.set('family-a', 'lia');
    server.guardianLookupFails = true;

    const result = await useCases.account.listInvites.execute();

    expect(result.success).toBe(false);
    expect(sent).toEqual([]);
  });

  // The API refuses every request naming an archived child, which would make child mode inescapable.
  it('is left out of the PIN check that ends child mode', async () => {
    const { ports, useCases, sent, signIn } = app();
    await signIn('ana');
    await ports.activeChild.set('family-a', 'archived-meanwhile');

    await useCases.account.exitChildMode.execute({ pin: '1234' });

    expect(sent).toEqual([{ path: '/guardian-pin/verify', child: null }]);
    expect(await ports.activeChild.all()).toEqual({});
  });
});
