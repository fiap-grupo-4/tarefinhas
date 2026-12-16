import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import {
  auth,
  createTestContext,
  createTestServer,
  ids,
  type TestContext,
} from '../../testing/test-application';

let app: FastifyInstance;
let context: TestContext;
const rewardId = '0a000000-0000-4000-8000-000000000101';

async function setup(balance: number, archived = false) {
  context = createTestContext();
  context.repositories.store.rewards.set(rewardId, {
    id: rewardId,
    familyId: ids.familyA,
    title: 'Escolher o filme',
    icon: 'film',
    cost: 80,
    archived,
  });
  if (balance > 0) {
    await context.repositories.gamification.insertLedgerEntry({
      familyId: ids.familyA,
      childId: ids.childA,
      amount: balance,
      reason: 'CREDIT_APPROVAL',
      referenceId: 'seed',
    });
  }
  ({ app } = await createTestServer(context));
}

afterEach(async () => {
  await app.close();
});

async function requestRedemption() {
  return app.inject({
    method: 'POST',
    url: '/redemptions',
    headers: auth.deviceA,
    payload: { rewardId },
  });
}

describe('Store (B-11, RN-38 to RN-41)', () => {
  it('debits on request', async () => {
    await setup(100);
    const response = await requestRedemption();
    expect(response.statusCode).toBe(201);
    expect(response.json()).toMatchObject({ status: 'REQUESTED', balance: 20 });
  });

  it('shows how many points are missing', async () => {
    await setup(65);
    const response = await requestRedemption();
    expect(response.statusCode).toBe(422);
    expect(response.json()).toMatchObject({
      code: 'INSUFFICIENT_BALANCE',
      details: { missing: 15 },
    });
  });

  it('refunds everything when cancelled', async () => {
    await setup(100);
    const { redemptionId } = (await requestRedemption()).json();
    context.repositories.store.redemptions.set('0a000000-0000-4000-8000-000000000102', {
      ...context.repositories.store.redemptions.get(redemptionId)!,
      id: '0a000000-0000-4000-8000-000000000102',
    });
    const cancelled = await app.inject({
      method: 'POST',
      url: '/redemptions/0a000000-0000-4000-8000-000000000102/cancel',
      headers: auth.guardianA,
    });
    expect(cancelled.json()).toMatchObject({ status: 'CANCELLED', balance: 100 });
    const again = await app.inject({
      method: 'POST',
      url: '/redemptions/0a000000-0000-4000-8000-000000000102/cancel',
      headers: auth.guardianA,
    });
    expect(again.statusCode).toBe(409);
  });

  it('delivers requested redemptions for the family only', async () => {
    await setup(100);
    const { redemptionId } = (await requestRedemption()).json();
    expect(redemptionId).toMatch(/^[0-9a-f-]{36}$/);
    const otherFamily = await app.inject({
      method: 'POST',
      url: `/redemptions/${redemptionId}/deliver`,
      headers: auth.guardianB,
    });
    expect(otherFamily.statusCode).toBe(404);
    const delivered = await app.inject({
      method: 'POST',
      url: `/redemptions/${redemptionId}/deliver`,
      headers: auth.guardianA,
    });
    expect(delivered.json()).toMatchObject({ status: 'DELIVERED', balance: 20 });
  });

  it('does not sell archived experiences', async () => {
    await setup(100, true);
    expect((await requestRedemption()).json().code).toBe('REWARD_ARCHIVED');
  });
});
