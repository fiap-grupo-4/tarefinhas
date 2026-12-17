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

async function setup(status: 'PENDING' | 'APPROVED' = 'PENDING') {
  context = createTestContext();
  seedOccurrence(context, { status });
  await context.repositories.alerts.savePushToken({
    familyId: ids.familyA,
    guardianId: ids.guardianA,
    token: 'ExponentPushToken[guardian-a]',
    platform: 'ios',
  });
  context.repositories.alerts.tokens.push({
    familyId: ids.familyA,
    childId: ids.childA,
    token: 'ExponentPushToken[child-a]',
    platform: 'android',
  });
  ({ app } = await createTestServer(context));
}

afterEach(async () => {
  await app.close();
});

describe('Help requests (B-14, RN-42 to RN-45)', () => {
  it('notifies every guardian immediately without changing points', async () => {
    await setup();
    const response = await app.inject({
      method: 'POST',
      url: `/occurrences/${ids.occurrence}/help`,
      headers: auth.deviceA,
    });
    expect(response.statusCode).toBe(201);
    expect(response.json().status).toBe('OPEN');
    expect(context.ports.push.sent).toEqual([
      expect.objectContaining({
        to: 'ExponentPushToken[guardian-a]',
        body: 'Lia pediu ajuda em Arrumar a mochila.',
      }),
    ]);
    expect(context.repositories.alerts.notifications).toContainEqual(
      expect.objectContaining({ guardianId: ids.guardianA, kind: 'HELP_REQUESTED' }),
    );
    expect(context.repositories.tasks.occurrences.get(ids.occurrence)?.helpRequested).toBe(true);
    expect(context.repositories.gamification.ledger).toHaveLength(0);
  });

  it('keeps a single open request per occurrence', async () => {
    await setup();
    await app.inject({
      method: 'POST',
      url: `/occurrences/${ids.occurrence}/help`,
      headers: auth.deviceA,
    });
    const duplicate = await app.inject({
      method: 'POST',
      url: `/occurrences/${ids.occurrence}/help`,
      headers: auth.deviceA,
    });
    expect(duplicate.statusCode).toBe(409);
    expect(duplicate.json().code).toBe('HELP_REQUEST_ALREADY_OPEN');
  });

  it('is not available for finished tasks', async () => {
    await setup('APPROVED');
    const response = await app.inject({
      method: 'POST',
      url: `/occurrences/${ids.occurrence}/help`,
      headers: auth.deviceA,
    });
    expect(response.json().code).toBe('HELP_NOT_ALLOWED');
  });

  it('is only available for the own occurrences', async () => {
    context = createTestContext();
    seedOccurrence(context, { childId: ids.childB, familyId: ids.familyB });
    ({ app } = await createTestServer(context));
    const response = await app.inject({
      method: 'POST',
      url: `/occurrences/${ids.occurrence}/help`,
      headers: auth.deviceA,
    });
    expect(response.statusCode).toBe(404);
    expect(response.json().code).toBe('NOT_FOUND');
  });

  it('does not let another family answer', async () => {
    await setup();
    await app.inject({
      method: 'POST',
      url: `/occurrences/${ids.occurrence}/help`,
      headers: auth.deviceA,
    });
    const [stored] = [...context.repositories.help.requests.values()];
    const helpRequestId = '0a000000-0000-4000-8000-000000000202';
    context.repositories.help.requests.delete(stored!.id);
    context.repositories.help.requests.set(helpRequestId, { ...stored!, id: helpRequestId });

    const otherFamily = await app.inject({
      method: 'POST',
      url: `/help-requests/${helpRequestId}/answer`,
      headers: auth.guardianB,
      payload: { answer: 'ON_THE_WAY' },
    });
    expect(otherFamily.statusCode).toBe(404);
    expect(otherFamily.json().code).toBe('NOT_FOUND');

    const missing = await app.inject({
      method: 'POST',
      url: '/help-requests/0a000000-0000-4000-8000-000000000299/answer',
      headers: auth.guardianA,
      payload: { answer: 'ON_THE_WAY' },
    });
    expect(missing.statusCode).toBe(404);
    expect(missing.json().code).toBe('NOT_FOUND');
  });

  it('tells the child that a guardian is on the way', async () => {
    await setup();
    await app.inject({
      method: 'POST',
      url: `/occurrences/${ids.occurrence}/help`,
      headers: auth.deviceA,
    });
    const [stored] = [...context.repositories.help.requests.values()];
    const helpRequestId = '0a000000-0000-4000-8000-000000000201';
    context.repositories.help.requests.delete(stored!.id);
    context.repositories.help.requests.set(helpRequestId, { ...stored!, id: helpRequestId });

    const answered = await app.inject({
      method: 'POST',
      url: `/help-requests/${helpRequestId}/answer`,
      headers: auth.guardianA,
      payload: { answer: 'ON_THE_WAY' },
    });
    expect(answered.json()).toEqual({ helpRequestId, status: 'ON_THE_WAY' });
    expect(context.ports.push.sent.at(-1)).toMatchObject({
      to: 'ExponentPushToken[child-a]',
      body: 'Ana está indo te ajudar.',
    });
    const resolved = await app.inject({
      method: 'POST',
      url: `/help-requests/${helpRequestId}/answer`,
      headers: auth.guardianA,
      payload: { answer: 'RESOLVED' },
    });
    expect(resolved.json().status).toBe('RESOLVED');
    const closed = await app.inject({
      method: 'POST',
      url: `/help-requests/${helpRequestId}/answer`,
      headers: auth.guardianA,
      payload: { answer: 'ON_THE_WAY' },
    });
    expect(closed.json().code).toBe('HELP_REQUEST_CLOSED');
  });
});
