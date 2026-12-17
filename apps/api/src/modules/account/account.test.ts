import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import { sha256 } from '../../shared/crypto';
import {
  auth,
  createTestContext,
  createTestServer,
  ids,
  now,
  type TestContext,
} from '../../testing/test-application';

let app: FastifyInstance;
let context: TestContext;

async function setup() {
  context = createTestContext();
  ({ app } = await createTestServer(context));
}

afterEach(async () => {
  await app.close();
});

async function setPin(pin = '1234') {
  return app.inject({
    method: 'PUT',
    url: '/guardian-pin',
    headers: auth.guardianA,
    payload: { pin },
  });
}

describe('Guardian PIN (RN-07)', () => {
  it('stores only a hash and validates the PIN', async () => {
    await setup();
    expect((await setPin()).statusCode).toBe(204);
    expect(context.repositories.account.pins.get(ids.familyA)?.pinHash).not.toContain('1234');
    const valid = await app.inject({
      method: 'POST',
      url: '/guardian-pin/verify',
      headers: auth.guardianA,
      payload: { pin: '1234' },
    });
    expect(valid.json()).toEqual({ valid: true });
    const invalid = await app.inject({
      method: 'POST',
      url: '/guardian-pin/verify',
      headers: auth.guardianA,
      payload: { pin: '0000' },
    });
    expect(invalid.statusCode).toBe(422);
    expect(invalid.json().code).toBe('INVALID_PIN');
  });

  it('locks after repeated wrong attempts', async () => {
    await setup();
    await setPin();
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await app.inject({
        method: 'POST',
        url: '/guardian-pin/verify',
        headers: auth.guardianA,
        payload: { pin: '9999' },
      });
    }
    const locked = await app.inject({
      method: 'POST',
      url: '/guardian-pin/verify',
      headers: auth.guardianA,
      payload: { pin: '1234' },
    });
    expect(locked.statusCode).toBe(429);
    expect(locked.json().code).toBe('PIN_ATTEMPTS_EXCEEDED');
  });

  it('rejects invalid formats', async () => {
    await setup();
    expect((await setPin('12a4')).statusCode).toBe(400);
  });
});

describe('Device pairing (B-04, RN-06)', () => {
  async function createCode() {
    const response = await app.inject({
      method: 'POST',
      url: `/children/${ids.childA}/pairing-codes`,
      headers: auth.guardianA,
    });
    return response.json() as { code: string; expiresAt: string };
  }

  it('generates a six digit code valid for ten minutes', async () => {
    await setup();
    const { code, expiresAt } = await createCode();
    expect(code).toMatch(/^\d{6}$/);
    expect(new Date(expiresAt).getTime() - now.getTime()).toBe(10 * 60_000);
    expect(context.repositories.account.pairingCodes[0]?.codeHash).toBe(sha256(code));
  });

  it('links an anonymous device session to the child once', async () => {
    await setup();
    const { code } = await createCode();
    const redeemed = await app.inject({
      method: 'POST',
      url: '/pairing/redeem',
      headers: auth.anonymous,
      payload: { code },
    });
    expect(redeemed.json()).toEqual({
      childId: ids.childA,
      familyId: ids.familyA,
      nickname: 'Lia',
      avatar: 'fox',
    });
    expect(await context.repositories.account.resolveActor(ids.anonymousUser, true)).toMatchObject({
      role: 'CHILD',
      childId: ids.childA,
    });
    const reused = await app.inject({
      method: 'POST',
      url: '/pairing/redeem',
      headers: { authorization: 'Bearer anon:0c000000-0000-4000-8000-000000000009' },
      payload: { code },
    });
    expect(reused.json().code).toBe('PAIRING_CODE_INVALID');
  });

  it('gives a clear message for expired codes', async () => {
    await setup();
    const { code } = await createCode();
    const stored = context.repositories.account.pairingCodes[0];
    if (stored) stored.expiresAt = new Date(now.getTime() - 1);
    const response = await app.inject({
      method: 'POST',
      url: '/pairing/redeem',
      headers: auth.anonymous,
      payload: { code },
    });
    expect(response.json().code).toBe('PAIRING_CODE_EXPIRED');
  });

  it('rate limits repeated redeem attempts', async () => {
    await setup();
    let last;
    for (let attempt = 0; attempt < 11; attempt += 1) {
      last = await app.inject({
        method: 'POST',
        url: '/pairing/redeem',
        headers: auth.anonymous,
        payload: { code: 'bad' },
      });
    }
    expect(last!.statusCode).toBe(429);
    expect(last!.json().code).toBe('RATE_LIMITED');
  });

  it('requires an anonymous session and a child of the family', async () => {
    await setup();
    const { code } = await createCode();
    const registered = await app.inject({
      method: 'POST',
      url: '/pairing/redeem',
      headers: auth.newUser,
      payload: { code },
    });
    expect(registered.statusCode).toBe(403);
    const otherFamily = await app.inject({
      method: 'POST',
      url: `/children/${ids.childB}/pairing-codes`,
      headers: auth.guardianA,
    });
    expect(otherFamily.statusCode).toBe(404);
  });

  it('revokes paired devices', async () => {
    await setup();
    const deviceId = context.repositories.account.devices[0]?.id ?? '';
    context.repositories.account.devices[0]!.id = '0a000000-0000-4000-8000-0000000000e1';
    const response = await app.inject({
      method: 'DELETE',
      url: `/child-devices/0a000000-0000-4000-8000-0000000000e1`,
      headers: auth.guardianA,
    });
    expect(deviceId).not.toBe('');
    expect(response.statusCode).toBe(204);
    expect((await context.repositories.account.resolveActor(ids.deviceUserA, true)).role).toBe(
      'UNLINKED',
    );
  });

  it('only revokes known devices of the own family', async () => {
    await setup();
    const url = '/child-devices/0a000000-0000-4000-8000-0000000000e1';
    context.repositories.account.devices[0]!.id = '0a000000-0000-4000-8000-0000000000e1';

    const otherFamily = await app.inject({ method: 'DELETE', url, headers: auth.guardianB });
    expect(otherFamily.statusCode).toBe(404);
    expect(otherFamily.json().code).toBe('NOT_FOUND');

    const missing = await app.inject({
      method: 'DELETE',
      url: '/child-devices/0a000000-0000-4000-8000-0000000000e2',
      headers: auth.guardianA,
    });
    expect(missing.statusCode).toBe(404);
    expect(missing.json().code).toBe('NOT_FOUND');

    expect((await app.inject({ method: 'DELETE', url, headers: auth.guardianA })).statusCode).toBe(
      204,
    );
    const again = await app.inject({ method: 'DELETE', url, headers: auth.guardianA });
    expect(again.statusCode).toBe(404);
    expect(again.json().code).toBe('NOT_FOUND');
  });
});

describe('Invites (B-13, RN-03, RN-04)', () => {
  async function createInvite() {
    const response = await app.inject({
      method: 'POST',
      url: '/invites',
      headers: auth.guardianA,
      payload: { email: 'carla@example.com' },
    });
    return response.json() as { id: string; token: string; url: string; expiresAt: string };
  }

  it('creates a single-use link valid for seven days', async () => {
    await setup();
    const invite = await createInvite();
    expect(invite.url).toBe(`http://localhost:3000/convite/${invite.token}`);
    expect(new Date(invite.expiresAt).getTime() - now.getTime()).toBe(7 * 24 * 60 * 60_000);
    const accepted = await app.inject({
      method: 'POST',
      url: `/invites/${invite.token}/accept`,
      headers: auth.newUser,
      payload: { displayName: 'Carla' },
    });
    expect(accepted.json()).toMatchObject({ familyId: ids.familyA });
    expect((await context.repositories.account.resolveActor(ids.newUser, false)).role).toBe(
      'GUARDIAN',
    );

    const reused = await app.inject({
      method: 'POST',
      url: `/invites/${invite.token}/accept`,
      headers: { authorization: 'Bearer user:0c000000-0000-4000-8000-000000000008' },
      payload: { displayName: 'Outro' },
    });
    expect(reused.json().code).toBe('INVITE_ALREADY_USED');
  });

  it('refuses cancelled and expired invites', async () => {
    await setup();
    const invite = await createInvite();
    const stored = context.repositories.account.invites[0]!;
    stored.id = '0a000000-0000-4000-8000-0000000000f1';
    const cancelled = await app.inject({
      method: 'POST',
      url: `/invites/${stored.id}/cancel`,
      headers: auth.guardianA,
    });
    expect(cancelled.statusCode).toBe(204);
    const accept = await app.inject({
      method: 'POST',
      url: `/invites/${invite.token}/accept`,
      headers: auth.newUser,
      payload: { displayName: 'Carla' },
    });
    expect(accept.json().code).toBe('INVITE_CANCELLED');

    const second = await createInvite();
    context.repositories.account.invites[1]!.expiresAt = new Date(now.getTime() - 1);
    const expired = await app.inject({
      method: 'POST',
      url: `/invites/${second.token}/accept`,
      headers: auth.newUser,
      payload: { displayName: 'Carla' },
    });
    expect(expired.json().code).toBe('INVITE_EXPIRED');
    const list = await app.inject({ method: 'GET', url: '/invites', headers: auth.guardianA });
    expect(list.json().map((item: { status: string }) => item.status)).toEqual([
      'CANCELLED',
      'EXPIRED',
    ]);
  });

  it('rejects an invalid email and non-guardian actors', async () => {
    await setup();
    const invalid = await app.inject({
      method: 'POST',
      url: '/invites',
      headers: auth.guardianA,
      payload: { email: 'not-an-email' },
    });
    expect(invalid.statusCode).toBe(400);
    expect(invalid.json().code).toBe('VALIDATION_ERROR');
    const denied = await app.inject({
      method: 'POST',
      url: '/invites',
      headers: auth.deviceA,
      payload: {},
    });
    expect(denied.statusCode).toBe(403);
    expect(denied.json().code).toBe('FORBIDDEN');
  });

  it('only cancels pending invites of the own family', async () => {
    await setup();
    await createInvite();
    context.repositories.account.invites[0]!.id = '0a000000-0000-4000-8000-0000000000f2';
    const url = '/invites/0a000000-0000-4000-8000-0000000000f2/cancel';

    const otherFamily = await app.inject({ method: 'POST', url, headers: auth.guardianB });
    expect(otherFamily.statusCode).toBe(404);
    expect(otherFamily.json().code).toBe('NOT_FOUND');

    const missing = await app.inject({
      method: 'POST',
      url: '/invites/0a000000-0000-4000-8000-0000000000f3/cancel',
      headers: auth.guardianA,
    });
    expect(missing.statusCode).toBe(404);
    expect(missing.json().code).toBe('NOT_FOUND');

    expect((await app.inject({ method: 'POST', url, headers: auth.guardianA })).statusCode).toBe(
      204,
    );
    const again = await app.inject({ method: 'POST', url, headers: auth.guardianA });
    expect(again.statusCode).toBe(409);
    expect(again.json().code).toBe('INVITE_CANCELLED');
  });

  it('does not let a guardian join a second family', async () => {
    await setup();
    const invite = await createInvite();
    const response = await app.inject({
      method: 'POST',
      url: `/invites/${invite.token}/accept`,
      headers: auth.guardianB,
      payload: { displayName: 'Bia' },
    });
    expect(response.statusCode).toBe(403);
  });
});

describe('Family deletion (B-18)', () => {
  it('requires the PIN and removes data, files and device accounts', async () => {
    await setup();
    await setPin();
    context.ports.storage.files.set(`${ids.familyA}/${ids.childA}/o/photo.jpg`, now);
    const wrong = await app.inject({
      method: 'DELETE',
      url: '/family',
      headers: auth.guardianA,
      payload: { pin: '0000' },
    });
    expect(wrong.statusCode).toBe(422);
    expect(wrong.json().code).toBe('INVALID_PIN');
    const response = await app.inject({
      method: 'DELETE',
      url: '/family',
      headers: auth.guardianA,
      payload: { pin: '1234' },
    });
    expect(response.statusCode).toBe(204);
    expect(context.repositories.account.deletedFamilies).toEqual([ids.familyA]);
    expect(context.ports.storage.files.size).toBe(0);
    expect(context.ports.authAdmin.deleted).toEqual([ids.deviceUserA]);
  });
});
