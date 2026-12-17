import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import {
  auth,
  createTestContext,
  createTestServer,
  ids,
  seedOccurrence,
  type TestContext,
} from '../../testing/test-application';

let app: FastifyInstance;
let context: TestContext;

async function setup(seed?: (context: TestContext) => void) {
  context = createTestContext();
  seed?.(context);
  ({ app } = await createTestServer(context));
}

afterEach(async () => {
  await app.close();
});

describe('Approvals (B-05, RN-28 to RN-31)', () => {
  it('approves, credits points and records who decided', async () => {
    await setup((ctx) => seedOccurrence(ctx, { status: 'SUBMITTED' }));
    const response = await app.inject({
      method: 'POST',
      url: '/approvals',
      headers: auth.guardianA,
      payload: { occurrenceId: ids.occurrence, decision: 'APPROVE' },
    });
    expect(response.json()).toEqual({
      occurrenceId: ids.occurrence,
      status: 'APPROVED',
      pointsCredited: 10,
      experienceGained: 1,
      balance: 10,
    });
    expect(context.repositories.approvals.records[0]).toMatchObject({
      guardianId: ids.guardianA,
      decision: 'APPROVE',
    });
    expect(context.repositories.alerts.notifications).toContainEqual(
      expect.objectContaining({ childId: ids.childA, kind: 'OCCURRENCE_APPROVED' }),
    );
  });

  it('approves only once and never credits twice', async () => {
    await setup((ctx) => seedOccurrence(ctx, { status: 'SUBMITTED' }));
    const payload = { occurrenceId: ids.occurrence, decision: 'APPROVE' };
    await app.inject({ method: 'POST', url: '/approvals', headers: auth.guardianA, payload });
    const again = await app.inject({
      method: 'POST',
      url: '/approvals',
      headers: auth.guardianA,
      payload,
    });
    expect(again.statusCode).toBe(409);
    expect(again.json().code).toBe('OCCURRENCE_ALREADY_APPROVED');
    expect(context.repositories.gamification.ledger).toHaveLength(1);
  });

  it('returns with guidance and without debiting points', async () => {
    await setup((ctx) => seedOccurrence(ctx, { status: 'SUBMITTED' }));
    const missing = await app.inject({
      method: 'POST',
      url: '/approvals',
      headers: auth.guardianA,
      payload: { occurrenceId: ids.occurrence, decision: 'RETURN' },
    });
    expect(missing.json().code).toBe('RETURN_MESSAGE_REQUIRED');

    const returned = await app.inject({
      method: 'POST',
      url: '/approvals',
      headers: auth.guardianA,
      payload: {
        occurrenceId: ids.occurrence,
        decision: 'RETURN',
        message: 'Falta guardar o estojo',
      },
    });
    expect(returned.json()).toMatchObject({ status: 'RETURNED', pointsCredited: 0, balance: 0 });
    expect(context.repositories.gamification.ledger).toHaveLength(0);
    expect(context.repositories.approvals.records[0]?.message).toBe('Falta guardar o estojo');
  });

  it('reports each batch item separately (RN-28)', async () => {
    const approved = '0a000000-0000-4000-8000-0000000000d1';
    const pending = '0a000000-0000-4000-8000-0000000000d2';
    const unknown = '0a000000-0000-4000-8000-0000000000d3';
    await setup((ctx) => {
      seedOccurrence(ctx, { status: 'SUBMITTED' });
      seedOccurrence(ctx, { id: approved, status: 'APPROVED' });
      seedOccurrence(ctx, { id: pending, status: 'PENDING' });
    });
    const response = await app.inject({
      method: 'POST',
      url: '/approvals/batch',
      headers: auth.guardianA,
      payload: { occurrenceIds: [ids.occurrence, approved, pending, unknown] },
    });
    expect(response.json().results).toEqual([
      { occurrenceId: ids.occurrence, outcome: 'APPROVED' },
      {
        occurrenceId: approved,
        outcome: 'ALREADY_HANDLED',
        errorCode: 'OCCURRENCE_ALREADY_APPROVED',
      },
      { occurrenceId: pending, outcome: 'FAILED', errorCode: 'INVALID_TRANSITION' },
      { occurrenceId: unknown, outcome: 'FAILED', errorCode: 'NOT_FOUND' },
    ]);
    const denied = await app.inject({
      method: 'POST',
      url: '/approvals/batch',
      headers: auth.deviceA,
      payload: { occurrenceIds: [ids.occurrence] },
    });
    expect(denied.statusCode).toBe(403);
    expect(denied.json().code).toBe('FORBIDDEN');
  });

  it('does not let another family decide', async () => {
    await setup((ctx) => seedOccurrence(ctx, { status: 'SUBMITTED' }));
    const response = await app.inject({
      method: 'POST',
      url: '/approvals',
      headers: auth.guardianB,
      payload: { occurrenceId: ids.occurrence, decision: 'APPROVE' },
    });
    expect(response.statusCode).toBe(404);
  });

  it('lists the approval history of the family', async () => {
    await setup((ctx) => seedOccurrence(ctx, { status: 'SUBMITTED' }));
    await app.inject({
      method: 'POST',
      url: '/approvals',
      headers: auth.guardianA,
      payload: { occurrenceId: ids.occurrence, decision: 'APPROVE' },
    });
    const history = await app.inject({
      method: 'GET',
      url: '/approvals/history',
      headers: auth.guardianA,
    });
    expect(history.json()).toHaveLength(1);
    const other = await app.inject({
      method: 'GET',
      url: '/approvals/history',
      headers: auth.guardianB,
    });
    expect(other.json()).toHaveLength(0);
    const denied = await app.inject({
      method: 'GET',
      url: '/approvals/history',
      headers: auth.deviceA,
    });
    expect(denied.statusCode).toBe(403);
    expect(denied.json().code).toBe('FORBIDDEN');
  });
});

describe('Gamification read endpoints', () => {
  it('returns statement and progress to the family only', async () => {
    await setup((ctx) => seedOccurrence(ctx, { status: 'SUBMITTED' }));
    await app.inject({
      method: 'POST',
      url: '/approvals',
      headers: auth.guardianA,
      payload: { occurrenceId: ids.occurrence, decision: 'APPROVE' },
    });
    const statement = await app.inject({
      method: 'GET',
      url: `/children/${ids.childA}/points-statement`,
      headers: auth.deviceA,
    });
    expect(statement.json()).toMatchObject({
      balance: 10,
      entries: [{ amount: 10, reason: 'CREDIT_APPROVAL' }],
    });
    const progress = await app.inject({
      method: 'GET',
      url: `/children/${ids.childA}/progress`,
      headers: auth.guardianA,
    });
    expect(progress.json()).toMatchObject({ balance: 10, achievements: ['FIRST_TASK'] });
    const denied = await app.inject({
      method: 'GET',
      url: `/children/${ids.childA}/progress`,
      headers: auth.guardianB,
    });
    expect(denied.statusCode).toBe(403);
  });

  it('denies read access outside the family and to other children', async () => {
    await setup();
    for (const url of [
      `/children/${ids.childA}/points-statement`,
      `/children/${ids.childA}/progress`,
    ]) {
      const otherFamily = await app.inject({ method: 'GET', url, headers: auth.guardianB });
      expect(otherFamily.statusCode).toBe(403);
      expect(otherFamily.json().code).toBe('FORBIDDEN');
    }
    const otherChild = await app.inject({
      method: 'GET',
      url: `/children/${ids.childB}/points-statement`,
      headers: auth.deviceA,
    });
    expect(otherChild.statusCode).toBe(403);
    expect(otherChild.json().code).toBe('FORBIDDEN');
  });
});
