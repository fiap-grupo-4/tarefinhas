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

const occurrenceUrl = (action: string) => `/occurrences/${ids.occurrence}/${action}`;

describe('Guided task flow (B-05, RN-16 to RN-19)', () => {
  it('starts, completes steps in order and submits for confirmation', async () => {
    await setup((ctx) => seedOccurrence(ctx, { stepCount: 2 }));
    expect(
      (
        await app.inject({ method: 'POST', url: occurrenceUrl('start'), headers: auth.deviceA })
      ).json(),
    ).toMatchObject({
      status: 'IN_PROGRESS',
    });

    const outOfOrder = await app.inject({
      method: 'POST',
      url: occurrenceUrl('steps/2/complete'),
      headers: auth.deviceA,
    });
    expect(outOfOrder.statusCode).toBe(422);
    expect(outOfOrder.json().code).toBe('STEP_OUT_OF_ORDER');

    const early = await app.inject({
      method: 'POST',
      url: occurrenceUrl('submit'),
      headers: auth.deviceA,
      payload: {},
    });
    expect(early.json().code).toBe('STEPS_INCOMPLETE');

    for (const step of [1, 2]) {
      const response = await app.inject({
        method: 'POST',
        url: occurrenceUrl(`steps/${step}/complete`),
        headers: auth.deviceA,
      });
      expect(response.json().currentStep).toBe(step);
    }
    const submitted = await app.inject({
      method: 'POST',
      url: occurrenceUrl('submit'),
      headers: auth.deviceA,
      payload: {},
    });
    expect(submitted.statusCode).toBe(200);
    expect(submitted.json()).toMatchObject({ status: 'SUBMITTED', pointsCredited: 0, balance: 0 });
  });

  it('approves and credits immediately at trust level (RN-26)', async () => {
    await setup((ctx) =>
      seedOccurrence(ctx, { status: 'IN_PROGRESS', confirmationLevel: 'TRUST' }),
    );
    const response = await app.inject({
      method: 'POST',
      url: occurrenceUrl('submit'),
      headers: auth.deviceA,
      payload: {},
    });
    expect(response.json()).toMatchObject({
      status: 'APPROVED',
      pointsCredited: 10,
      experienceGained: 2,
      balance: 10,
    });
    expect(context.repositories.alerts.notifications.map((n) => n.kind)).toContain(
      'OCCURRENCE_APPROVED',
    );
    expect(context.repositories.gamification.achievements.get(ids.childA)).toContain('FIRST_TASK');
  });

  it('gives one experience when help was requested (RN-35)', async () => {
    await setup((ctx) =>
      seedOccurrence(ctx, {
        status: 'IN_PROGRESS',
        confirmationLevel: 'TRUST',
        helpRequested: true,
      }),
    );
    const response = await app.inject({
      method: 'POST',
      url: occurrenceUrl('submit'),
      headers: auth.deviceA,
      payload: {},
    });
    expect(response.json().experienceGained).toBe(1);
  });

  it('requires a photo of the own occurrence at evidence level', async () => {
    await setup((ctx) =>
      seedOccurrence(ctx, { status: 'IN_PROGRESS', confirmationLevel: 'EVIDENCE' }),
    );
    const missing = await app.inject({
      method: 'POST',
      url: occurrenceUrl('submit'),
      headers: auth.deviceA,
      payload: {},
    });
    expect(missing.json().code).toBe('EVIDENCE_REQUIRED');

    const foreign = await app.inject({
      method: 'POST',
      url: occurrenceUrl('submit'),
      headers: auth.deviceA,
      payload: { evidencePath: `${ids.familyB}/x/y/photo.jpg` },
    });
    expect(foreign.json().code).toBe('EVIDENCE_REQUIRED');

    const upload = await app.inject({
      method: 'POST',
      url: '/evidence/upload-url',
      headers: auth.deviceA,
      payload: { occurrenceId: ids.occurrence },
    });
    expect(upload.statusCode).toBe(200);
    const { path } = upload.json();
    expect(path).toMatch(new RegExp(`^${ids.familyA}/${ids.childA}/${ids.occurrence}/`));

    const submitted = await app.inject({
      method: 'POST',
      url: occurrenceUrl('submit'),
      headers: auth.deviceA,
      payload: { evidencePath: path },
    });
    expect(submitted.json().status).toBe('SUBMITTED');
  });

  it('refuses evidence upload for other confirmation levels', async () => {
    await setup((ctx) => seedOccurrence(ctx, { status: 'IN_PROGRESS' }));
    const response = await app.inject({
      method: 'POST',
      url: '/evidence/upload-url',
      headers: auth.deviceA,
      payload: { occurrenceId: ids.occurrence },
    });
    expect(response.statusCode).toBe(409);
  });

  it('hides occurrences of other children', async () => {
    await setup((ctx) => seedOccurrence(ctx, { childId: ids.childB, familyId: ids.familyB }));
    for (const action of ['start', 'steps/1/complete', 'submit']) {
      const response = await app.inject({
        method: 'POST',
        url: occurrenceUrl(action),
        headers: auth.deviceA,
        payload: {},
      });
      expect(response.statusCode).toBe(404);
      expect(response.json().code).toBe('NOT_FOUND');
    }
    const upload = await app.inject({
      method: 'POST',
      url: '/evidence/upload-url',
      headers: auth.deviceA,
      payload: { occurrenceId: ids.occurrence },
    });
    expect(upload.statusCode).toBe(404);
    expect(upload.json().code).toBe('NOT_FOUND');
  });

  it('rejects invalid transitions', async () => {
    await setup((ctx) => seedOccurrence(ctx, { status: 'APPROVED' }));
    const response = await app.inject({
      method: 'POST',
      url: occurrenceUrl('start'),
      headers: auth.deviceA,
    });
    expect(response.statusCode).toBe(409);
    expect(response.json().code).toBe('INVALID_TRANSITION');
  });
});

describe('I choose (B-16)', () => {
  const groupId = '0a000000-0000-4000-8000-000000000081';
  const taskA = '0a000000-0000-4000-8000-000000000091';
  const taskB = '0a000000-0000-4000-8000-000000000092';

  function seedGroup(ctx: TestContext) {
    ctx.repositories.tasks.choiceGroups.set(groupId, {
      id: groupId,
      familyId: ids.familyA,
      title: 'Escolha',
      taskIds: [taskA, taskB],
    });
    seedOccurrence(ctx, { id: '0a000000-0000-4000-8000-0000000000a1', taskId: taskA });
    seedOccurrence(ctx, { id: '0a000000-0000-4000-8000-0000000000a2', taskId: taskB });
  }

  it('records and changes the choice while pending', async () => {
    await setup(seedGroup);
    const first = await app.inject({
      method: 'POST',
      url: `/choice-groups/${groupId}/choose`,
      headers: auth.deviceA,
      payload: { day: '2026-12-16', taskId: taskA },
    });
    expect(first.json()).toEqual({
      chosenTaskId: taskA,
      occurrenceId: '0a000000-0000-4000-8000-0000000000a1',
    });
    const second = await app.inject({
      method: 'POST',
      url: `/choice-groups/${groupId}/choose`,
      headers: auth.deviceA,
      payload: { day: '2026-12-16', taskId: taskB },
    });
    expect(second.json().chosenTaskId).toBe(taskB);
  });

  it('locks the choice after the chosen task started', async () => {
    await setup(seedGroup);
    await app.inject({
      method: 'POST',
      url: `/choice-groups/${groupId}/choose`,
      headers: auth.deviceA,
      payload: { day: '2026-12-16', taskId: taskA },
    });
    await context.repositories.tasks.updateOccurrence('0a000000-0000-4000-8000-0000000000a1', {
      status: 'IN_PROGRESS',
    });
    const response = await app.inject({
      method: 'POST',
      url: `/choice-groups/${groupId}/choose`,
      headers: auth.deviceA,
      payload: { day: '2026-12-16', taskId: taskB },
    });
    expect(response.json().code).toBe('CHOICE_LOCKED');
  });

  it('rejects unknown groups and options not planned for the day', async () => {
    await setup(seedGroup);
    const missing = await app.inject({
      method: 'POST',
      url: '/choice-groups/0a000000-0000-4000-8000-000000000099/choose',
      headers: auth.deviceA,
      payload: { day: '2026-12-16', taskId: taskA },
    });
    expect(missing.statusCode).toBe(404);
    expect(missing.json().code).toBe('NOT_FOUND');

    const notPlanned = await app.inject({
      method: 'POST',
      url: `/choice-groups/${groupId}/choose`,
      headers: auth.deviceA,
      payload: { day: '2026-12-16', taskId: ids.task },
    });
    expect(notPlanned.statusCode).toBe(400);
    expect(notPlanned.json().code).toBe('INVALID_CHOICE');
  });
});

describe('Free order (RN-22)', () => {
  it('reorders free-order occurrences of a period', async () => {
    const first = '0a000000-0000-4000-8000-0000000000b1';
    const second = '0a000000-0000-4000-8000-0000000000b2';
    await setup((ctx) => {
      seedOccurrence(ctx, { id: first, freeOrder: true });
      seedOccurrence(ctx, {
        id: second,
        taskId: '0a000000-0000-4000-8000-0000000000b3',
        freeOrder: true,
      });
    });
    const response = await app.inject({
      method: 'POST',
      url: '/occurrences/reorder',
      headers: auth.deviceA,
      payload: { day: '2026-12-16', period: 'MORNING', orderedIds: [second, first] },
    });
    expect(response.json()).toEqual([
      { id: second, position: 1 },
      { id: first, position: 2 },
    ]);
  });

  it('rejects orderings that do not match the free-order occurrences of the period', async () => {
    const free = '0a000000-0000-4000-8000-0000000000b1';
    await setup((ctx) => {
      seedOccurrence(ctx, { id: free, freeOrder: true });
      seedOccurrence(ctx, { id: ids.occurrence });
    });
    const withFixedOrder = await app.inject({
      method: 'POST',
      url: '/occurrences/reorder',
      headers: auth.deviceA,
      payload: { day: '2026-12-16', period: 'MORNING', orderedIds: [free, ids.occurrence] },
    });
    expect(withFixedOrder.statusCode).toBe(400);
    expect(withFixedOrder.json().code).toBe('INVALID_ORDER');

    const wrongPeriod = await app.inject({
      method: 'POST',
      url: '/occurrences/reorder',
      headers: auth.deviceA,
      payload: { day: '2026-12-16', period: 'NIGHT', orderedIds: [free] },
    });
    expect(wrongPeriod.statusCode).toBe(400);
    expect(wrongPeriod.json().code).toBe('INVALID_ORDER');
  });
});

describe('Task occurrence sync (RN-12 to RN-14)', () => {
  function seedTask(ctx: TestContext, archived = false) {
    ctx.repositories.tasks.tasks.set(ids.task, {
      task: {
        id: ids.task,
        familyId: ids.familyA,
        supportLevel: 'FULL',
        categoryId: ids.skill,
        title: 'Ler um livro',
        icon: 'book',
        recurrence: { type: 'DAILY' },
        period: 'NIGHT',
        confirmationLevel: 'GUARDIAN',
        points: 5 as never,
        freeOrder: false,
        archived,
      },
      childIds: [ids.childA],
      archivedChildIds: [],
    });
  }

  it('creates occurrences for the current and next week only once', async () => {
    await setup((ctx) => seedTask(ctx));
    const first = await app.inject({
      method: 'POST',
      url: `/tasks/${ids.task}/sync-occurrences`,
      headers: auth.guardianA,
    });
    expect(first.json()).toEqual({ created: 11, updated: 0, removed: 0 });
    const second = await app.inject({
      method: 'POST',
      url: `/tasks/${ids.task}/sync-occurrences`,
      headers: auth.guardianA,
    });
    expect(second.json()).toEqual({ created: 0, updated: 11, removed: 0 });
  });

  it('removes future pending occurrences when archived and keeps history', async () => {
    await setup((ctx) => {
      seedTask(ctx, true);
      seedOccurrence(ctx, { id: '0a000000-0000-4000-8000-0000000000c1', day: '2026-12-17' });
      seedOccurrence(ctx, {
        id: '0a000000-0000-4000-8000-0000000000c2',
        day: '2026-12-15',
        status: 'APPROVED',
      });
    });
    const response = await app.inject({
      method: 'POST',
      url: `/tasks/${ids.task}/sync-occurrences`,
      headers: auth.guardianA,
    });
    expect(response.json()).toEqual({ created: 0, updated: 0, removed: 1 });
    expect(context.repositories.tasks.occurrences.has('0a000000-0000-4000-8000-0000000000c2')).toBe(
      true,
    );
  });

  it('removes pending occurrences the task no longer produces after a recurrence or child change', async () => {
    await setup((ctx) => {
      seedTask(ctx);
      seedOccurrence(ctx, {
        id: '0a000000-0000-4000-8000-0000000000d1',
        day: '2026-12-17',
        childId: ids.childA,
      });
      seedOccurrence(ctx, {
        id: '0a000000-0000-4000-8000-0000000000d2',
        day: '2026-12-18',
        childId: ids.childB,
      });
    });
    const task = context.repositories.tasks.tasks.get(ids.task);
    if (!task) throw new Error('The sample task is missing');
    context.repositories.tasks.tasks.set(ids.task, {
      ...task,
      task: { ...task.task, recurrence: { type: 'ONCE', date: '2026-12-30' } },
    });

    const response = await app.inject({
      method: 'POST',
      url: `/tasks/${ids.task}/sync-occurrences`,
      headers: auth.guardianA,
    });

    expect(response.json()).toMatchObject({ removed: 2 });
    expect(context.repositories.tasks.occurrences.has('0a000000-0000-4000-8000-0000000000d1')).toBe(
      false,
    );
    expect(context.repositories.tasks.occurrences.has('0a000000-0000-4000-8000-0000000000d2')).toBe(
      false,
    );
  });

  it('keeps a pending occurrence a child asked help for, and counts only what it removed', async () => {
    await setup((ctx) => {
      seedTask(ctx);
      seedOccurrence(ctx, {
        id: '0a000000-0000-4000-8000-0000000000e1',
        day: '2026-12-17',
        childId: ids.childA,
        helpRequested: true,
      });
      seedOccurrence(ctx, {
        id: '0a000000-0000-4000-8000-0000000000e2',
        day: '2026-12-18',
        childId: ids.childB,
      });
    });
    const task = context.repositories.tasks.tasks.get(ids.task);
    if (!task) throw new Error('The sample task is missing');
    context.repositories.tasks.tasks.set(ids.task, {
      ...task,
      task: { ...task.task, recurrence: { type: 'ONCE', date: '2026-12-30' } },
    });

    const response = await app.inject({
      method: 'POST',
      url: `/tasks/${ids.task}/sync-occurrences`,
      headers: auth.guardianA,
    });

    expect(response.json()).toMatchObject({ removed: 1 });
    expect(context.repositories.tasks.occurrences.has('0a000000-0000-4000-8000-0000000000e1')).toBe(
      true,
    );
    expect(context.repositories.tasks.occurrences.has('0a000000-0000-4000-8000-0000000000e2')).toBe(
      false,
    );
  });

  it('is restricted to the task family', async () => {
    await setup((ctx) => seedTask(ctx));
    const response = await app.inject({
      method: 'POST',
      url: `/tasks/${ids.task}/sync-occurrences`,
      headers: auth.guardianB,
    });
    expect(response.statusCode).toBe(404);
  });
});
