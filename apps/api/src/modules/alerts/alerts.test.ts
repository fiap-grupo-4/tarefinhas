import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import {
  auth,
  createTestContext,
  createTestServer,
  ids,
  type TestContext,
} from '../../testing/test-application';
import { createExpoPushGateway } from './push-gateway';

let app: FastifyInstance;
let context: TestContext;
const jobs = { 'x-jobs-secret': 'jobs-secret-for-tests' };

async function setup() {
  context = createTestContext();
  context.repositories.alerts.recipients.push({
    guardianId: ids.guardianA,
    familyId: ids.familyA,
    timezone: 'America/Sao_Paulo',
    digestTime: '12:00',
  });
  await context.repositories.alerts.savePushToken({
    familyId: ids.familyA,
    guardianId: ids.guardianA,
    token: 'ExponentPushToken[guardian-a]',
    platform: 'ios',
  });
  ({ app } = await createTestServer(context));
}

afterEach(async () => {
  await app.close();
});

describe('Push tokens', () => {
  it('registers guardian and child devices', async () => {
    await setup();
    const guardian = await app.inject({
      method: 'POST',
      url: '/push-tokens',
      headers: auth.guardianA,
      payload: { token: 'ExponentPushToken[new-guardian]', platform: 'android' },
    });
    expect(guardian.statusCode).toBe(204);
    const child = await app.inject({
      method: 'POST',
      url: '/push-tokens',
      headers: auth.deviceA,
      payload: { token: 'ExponentPushToken[new-child]', platform: 'ios' },
    });
    expect(child.statusCode).toBe(204);
    expect(
      context.repositories.alerts.tokens.find((t) => t.token === 'ExponentPushToken[new-child]'),
    ).toMatchObject({
      childDeviceId: 'device-a',
    });
    const unlinked = await app.inject({
      method: 'POST',
      url: '/push-tokens',
      headers: auth.anonymous,
      payload: { token: 'ExponentPushToken[x-unlinked]', platform: 'ios' },
    });
    expect(unlinked.statusCode).toBe(403);
  });
});

describe('Daily digest (B-15, RN-49)', () => {
  it('sends nothing when there is no content', async () => {
    await setup();
    const response = await app.inject({ method: 'POST', url: '/jobs/daily-digest', headers: jobs });
    expect(response.json()).toEqual({ evaluated: 1, sent: 0 });
    expect(context.ports.push.sent).toHaveLength(0);
  });

  it('sends a single digest per day at the chosen local hour', async () => {
    await setup();
    context.repositories.alerts.content = {
      pendingConfirmations: 2,
      redemptionsToDeliver: 1,
      upcomingSchoolEvents: [{ title: 'Prova', day: '2026-12-17', childNickname: 'Lia' }],
    };
    const first = await app.inject({ method: 'POST', url: '/jobs/daily-digest', headers: jobs });
    expect(first.json().sent).toBe(1);
    expect(context.ports.push.sent[0]?.body).toBe(
      'Confirmações pendentes: 2. Trocas a entregar: 1. Eventos escolares próximos: 1.',
    );
    const second = await app.inject({ method: 'POST', url: '/jobs/daily-digest', headers: jobs });
    expect(second.json().sent).toBe(0);
  });

  it('skips guardians whose hour has not come', async () => {
    await setup();
    context.repositories.alerts.recipients[0]!.digestTime = '19:00';
    context.repositories.alerts.content.pendingConfirmations = 3;
    const response = await app.inject({ method: 'POST', url: '/jobs/daily-digest', headers: jobs });
    expect(response.json().sent).toBe(0);
  });
});

describe('Daily digest failures', () => {
  async function setupTwo() {
    await setup();
    const alerts = context.repositories.alerts;
    alerts.content.pendingConfirmations = 1;
    alerts.recipients.push({
      guardianId: 'guardian-second',
      familyId: ids.familyA,
      timezone: 'America/Sao_Paulo',
      digestTime: '12:00',
    });
    return alerts;
  }

  const runDigest = () => app.inject({ method: 'POST', url: '/jobs/daily-digest', headers: jobs });

  it('keeps going and leaves an unsent digest to be retried', async () => {
    const alerts = await setupTwo();
    const insert = alerts.insertNotifications.bind(alerts);
    alerts.insertNotifications = async (items) => {
      if (items.some((item) => item.guardianId === ids.guardianA)) throw new Error('insert failed');
      await insert(items);
    };

    const first = await runDigest();
    expect(first.json()).toEqual({ evaluated: 2, sent: 1 });
    expect(context.eventErrors).toHaveLength(1);

    alerts.insertNotifications = insert;
    const retry = await runDigest();
    expect(retry.json()).toEqual({ evaluated: 2, sent: 1 });
    expect(alerts.notifications.map((item) => item.guardianId).sort()).toEqual(
      [ids.guardianA, 'guardian-second'].sort(),
    );
  });

  it('skips a recipient with an invalid timezone without stopping the others', async () => {
    const alerts = await setupTwo();
    alerts.recipients[0]!.timezone = 'Not/AZone';
    const response = await runDigest();
    expect(response.json()).toEqual({ evaluated: 2, sent: 1 });
  });
});

describe('Quiet hours', () => {
  // The fixed clock reads 12:00 in America/Sao_Paulo.
  const around = { start: '11:00', end: '13:00' };
  const overnight = { start: '21:00', end: '07:00' };

  async function askForHelp() {
    await context.repositories.alerts.savePushToken({
      familyId: ids.familyA,
      guardianId: 'guardian-awake',
      token: 'ExponentPushToken[awake]',
      platform: 'ios',
    });
    context.repositories.alerts.guardians.push({
      id: 'guardian-awake',
      familyId: ids.familyA,
      displayName: 'Alex',
    });
    await context.application.events.publish('HelpRequested', {
      familyId: ids.familyA,
      childId: ids.childA,
      occurrenceId: 'occurrence-1',
      helpRequestId: 'help-1',
    });
  }

  const silentByToken = () =>
    Object.fromEntries(
      context.ports.push.sent.map((message) => [message.to, message.silent ?? false]),
    );

  it('silences only the guardian inside the window, and still records the notification', async () => {
    await setup();
    context.repositories.alerts.quietHours.set(ids.guardianA, around);
    await askForHelp();
    expect(silentByToken()).toEqual({
      'ExponentPushToken[guardian-a]': true,
      'ExponentPushToken[awake]': false,
    });
    expect(context.repositories.alerts.notifications.map((item) => item.guardianId)).toEqual(
      expect.arrayContaining([ids.guardianA, 'guardian-awake']),
    );
  });

  it('judges the window in the family timezone', async () => {
    await setup();
    context.repositories.alerts.quietHours.set(ids.guardianA, around);
    context.repositories.alerts.timezone = 'Asia/Tokyo';
    await askForHelp();
    expect(silentByToken()['ExponentPushToken[guardian-a]']).toBe(false);
    expect(context.eventErrors).toEqual([]);
  });

  it('silences the daily digest too', async () => {
    await setup();
    context.repositories.alerts.quietHours.set(ids.guardianA, around);
    context.repositories.alerts.content.pendingConfirmations = 1;
    await app.inject({ method: 'POST', url: '/jobs/daily-digest', headers: jobs });
    expect(silentByToken()['ExponentPushToken[guardian-a]']).toBe(true);
  });

  it('silences across midnight', async () => {
    await setup();
    // 15:00Z is 00:00 in Tokyo, inside a window that starts the previous day.
    context.repositories.alerts.quietHours.set(ids.guardianA, overnight);
    context.repositories.alerts.timezone = 'Asia/Tokyo';
    await askForHelp();
    expect(silentByToken()['ExponentPushToken[guardian-a]']).toBe(true);
  });

  it('sends the help push with sound when quiet hours cannot be read', async () => {
    await setup();
    context.repositories.alerts.quietHours.set(ids.guardianA, around);
    context.repositories.alerts.guardianQuietHours = async () => {
      throw new Error('database unavailable');
    };
    await askForHelp();
    expect(silentByToken()).toEqual({
      'ExponentPushToken[guardian-a]': false,
      'ExponentPushToken[awake]': false,
    });
    expect(context.eventErrors).toHaveLength(1);
  });

  it('sends the help push with sound when the family timezone is invalid', async () => {
    await setup();
    context.repositories.alerts.quietHours.set(ids.guardianA, around);
    context.repositories.alerts.timezone = 'Not/AZone';
    await askForHelp();
    expect(silentByToken()['ExponentPushToken[guardian-a]']).toBe(false);
    expect(context.eventErrors).toHaveLength(1);
  });

  it('keeps the sound outside the window', async () => {
    await setup();
    context.repositories.alerts.quietHours.set(ids.guardianA, overnight);
    await askForHelp();
    expect(silentByToken()['ExponentPushToken[guardian-a]']).toBe(false);
  });
});

describe('Expo push gateway', () => {
  it('sends silent messages without sound', async () => {
    const calls: unknown[] = [];
    const gateway = createExpoPushGateway({
      fetchImpl: (async (_url: string, init: RequestInit) => {
        calls.push(JSON.parse(String(init.body)));
        return new Response(null, { status: 200 });
      }) as typeof fetch,
    });
    await gateway.send([
      { to: 'ExponentPushToken[a]', title: 'T', body: 'B', silent: true },
      { to: 'ExponentPushToken[b]', title: 'T', body: 'B', silent: false },
    ]);
    expect(calls).toStrictEqual([
      [
        { to: 'ExponentPushToken[a]', title: 'T', body: 'B' },
        { to: 'ExponentPushToken[b]', title: 'T', body: 'B', sound: 'default' },
      ],
    ]);
  });

  it('posts only Expo tokens in batches and reports failures', async () => {
    const calls: unknown[] = [];
    const errors: unknown[] = [];
    const gateway = createExpoPushGateway({
      accessToken: 'token',
      fetchImpl: (async (_url: string, init: RequestInit) => {
        calls.push(JSON.parse(String(init.body)));
        return new Response(null, { status: calls.length === 1 ? 200 : 500 });
      }) as typeof fetch,
      onError: (error) => errors.push(error),
    });
    await gateway.send([
      { to: 'ExponentPushToken[a]', title: 'T', body: 'B' },
      { to: 'invalid', title: 'T', body: 'B' },
    ]);
    expect(calls).toEqual([
      [{ to: 'ExponentPushToken[a]', title: 'T', body: 'B', sound: 'default' }],
    ]);
    await gateway.send([{ to: 'ExponentPushToken[b]', title: 'T', body: 'B' }]);
    expect(errors).toHaveLength(1);
  });
});
