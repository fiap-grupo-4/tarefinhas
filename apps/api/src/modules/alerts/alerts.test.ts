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

describe('Expo push gateway', () => {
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
