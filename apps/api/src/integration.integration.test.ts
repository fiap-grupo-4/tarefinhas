import { randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { sql } from 'kysely';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApplication, repositoriesFor, type Application } from './application';
import { InMemoryPushGateway } from './modules/alerts';
import { buildServer } from './server';
import { InMemoryAuthAdmin } from './shared/auth-admin';
import { fixedClock } from './shared/clock';
import { createDatabase, kyselyUnitOfWork, type Database } from './shared/db';
import { createKyselyIdempotencyStore } from './shared/idempotency-store';
import { InMemoryStorageGateway } from './shared/storage';
import { testEnv, tokenVerifier } from './testing/test-application';

const now = new Date('2026-12-16T15:00:00.000Z');
let db: Database;
let application: Application;
let app: FastifyInstance;

const ids = {
  family: randomUUID(),
  guardianUserA: randomUUID(),
  guardianUserB: randomUUID(),
  guardianA: randomUUID(),
  guardianB: randomUUID(),
  child: randomUUID(),
  task: randomUUID(),
  reward: randomUUID(),
};

async function insertOccurrence(overrides: { day?: string; status?: string } = {}) {
  const task = await db
    .insertInto('task')
    .columns([
      'familyId',
      'categoryId',
      'title',
      'icon',
      'recurrence',
      'period',
      'confirmationLevel',
      'points',
    ])
    .expression((eb) =>
      eb
        .selectFrom('task')
        .select([
          'familyId',
          'categoryId',
          'title',
          'icon',
          'recurrence',
          'period',
          'confirmationLevel',
          'points',
        ])
        .where('id', '=', ids.task),
    )
    .returning('id')
    .executeTakeFirstOrThrow();
  const row = await db
    .insertInto('occurrence')
    .values({
      familyId: ids.family,
      taskId: task.id,
      childId: ids.child,
      day: overrides.day ?? '2026-12-16',
      status: overrides.status ?? 'SUBMITTED',
      pointsSnapshot: 10,
      titleSnapshot: 'Arrumar a mochila',
    })
    .returning('id')
    .executeTakeFirstOrThrow();
  return row.id;
}

async function ledgerCount() {
  const row = await db
    .selectFrom('pointsLedger')
    .select(sql<number>`count(*)::integer`.as('count'))
    .where('childId', '=', ids.child)
    .executeTakeFirstOrThrow();
  return row.count;
}

const guardianContext = (guardian: 'A' | 'B') => ({
  userId: guardian === 'A' ? ids.guardianUserA : ids.guardianUserB,
  familyId: ids.family,
  guardianId: guardian === 'A' ? ids.guardianA : ids.guardianB,
});

beforeAll(async () => {
  db = createDatabase(process.env.DATABASE_URL as string);
  await sql`insert into auth.users (id, email, aud, role) values
    (${ids.guardianUserA}, ${`${ids.guardianUserA}@test.dev`}, 'authenticated', 'authenticated'),
    (${ids.guardianUserB}, ${`${ids.guardianUserB}@test.dev`}, 'authenticated', 'authenticated')`.execute(
    db,
  );
  await db.insertInto('family').values({ id: ids.family, name: 'Integration family' }).execute();
  await db
    .insertInto('guardian')
    .values([
      {
        id: ids.guardianA,
        familyId: ids.family,
        authUserId: ids.guardianUserA,
        displayName: 'Ana',
      },
      {
        id: ids.guardianB,
        familyId: ids.family,
        authUserId: ids.guardianUserB,
        displayName: 'Bia',
      },
    ])
    .execute();
  await db
    .insertInto('child')
    .values({
      id: ids.child,
      familyId: ids.family,
      nickname: 'Lia',
      avatar: 'fox',
      schoolStage: 'ELEMENTARY_1',
    })
    .execute();
  const category = await db
    .selectFrom('category')
    .select('id')
    .where('familyId', 'is', null)
    .executeTakeFirstOrThrow();
  await db
    .insertInto('task')
    .values({
      id: ids.task,
      familyId: ids.family,
      categoryId: category.id,
      title: 'Arrumar a mochila',
      icon: 'backpack',
      recurrence: JSON.stringify({ type: 'DAILY' }),
      period: 'MORNING',
      confirmationLevel: 'GUARDIAN',
      points: 10,
    })
    .execute();
  await db
    .insertInto('taskAssignment')
    .values({ taskId: ids.task, childId: ids.child, familyId: ids.family })
    .execute();
  await db
    .insertInto('reward')
    .values({ id: ids.reward, familyId: ids.family, title: 'Filme', icon: 'film', cost: 15 })
    .execute();

  application = createApplication(
    {
      uow: kyselyUnitOfWork(db, repositoriesFor),
      verifier: tokenVerifier,
      idempotency: createKyselyIdempotencyStore(db),
      storage: new InMemoryStorageGateway(),
      authAdmin: new InMemoryAuthAdmin(),
      push: new InMemoryPushGateway(),
      clock: fixedClock(now),
    },
    testEnv(),
  );
  app = await buildServer({ env: testEnv(), application });
});

afterAll(async () => {
  await app?.close();
  await db.deleteFrom('family').where('id', '=', ids.family).execute();
  await sql`delete from auth.users where id in (${ids.guardianUserA}, ${ids.guardianUserB})`.execute(
    db,
  );
  await db.destroy();
});

describe('Approval concurrency (RN-30)', () => {
  it('credits a single time when two guardians approve simultaneously', async () => {
    const occurrenceId = await insertOccurrence();
    const before = await ledgerCount();
    const results = await Promise.all([
      application.useCases.confirmation.decide(guardianContext('A'), {
        occurrenceId,
        decision: 'APPROVE',
      }),
      application.useCases.confirmation.decide(guardianContext('B'), {
        occurrenceId,
        decision: 'APPROVE',
      }),
    ]);
    expect(results.filter((result) => result.success)).toHaveLength(1);
    expect(results.find((result) => !result.success)).toMatchObject({
      error: { code: 'OCCURRENCE_ALREADY_APPROVED' },
    });
    expect(await ledgerCount()).toBe(before + 1);
    const logs = await db
      .selectFrom('approvalLog')
      .selectAll()
      .where('occurrenceId', '=', occurrenceId)
      .execute();
    expect(logs).toHaveLength(1);
  });
});

describe('Idempotency (RNF-31)', () => {
  it('does not duplicate a repeated command', async () => {
    const occurrenceId = await insertOccurrence();
    const before = await ledgerCount();
    const request = {
      method: 'POST' as const,
      url: '/approvals',
      headers: {
        authorization: `Bearer user:${ids.guardianUserA}`,
        'idempotency-key': `approve-${occurrenceId}`,
      },
      payload: { occurrenceId, decision: 'APPROVE' },
    };
    const [first, second] = [await app.inject(request), await app.inject(request)];
    expect(first.statusCode).toBe(200);
    expect(second.statusCode).toBe(200);
    expect(second.json()).toEqual(first.json());
    expect(await ledgerCount()).toBe(before + 1);
  });
});

describe('Store refund (RN-40)', () => {
  it('returns every point when the guardian cancels', async () => {
    const occurrenceId = await insertOccurrence();
    await application.useCases.confirmation.decide(guardianContext('A'), {
      occurrenceId,
      decision: 'APPROVE',
    });
    const child = {
      userId: ids.guardianUserA,
      familyId: ids.family,
      childId: ids.child,
      mode: 'CHILD_MODE' as const,
    };
    const balanceBefore = (await application.useCases.gamification.pointsStatement(ids.child))
      .balance;
    const requested = await application.useCases.store.requestRedemption(child, ids.reward);
    if (!requested.success) throw requested.error;
    expect(requested.data.balance).toBe(balanceBefore - 15);
    const cancelled = await application.useCases.store.cancel(
      guardianContext('B'),
      requested.data.redemptionId,
    );
    expect(cancelled).toMatchObject({
      success: true,
      data: { status: 'CANCELLED', balance: balanceBefore },
    });
  });
});

describe('Task changes reach the stored occurrences (RN-12 to RN-14)', () => {
  it('removes pending occurrences a changed task no longer produces and keeps the started ones', async () => {
    const taskId = randomUUID();
    const secondChild = randomUUID();
    const category = await db
      .selectFrom('category')
      .select('id')
      .where('familyId', 'is', null)
      .executeTakeFirstOrThrow();
    await db
      .insertInto('child')
      .values({
        id: secondChild,
        familyId: ids.family,
        nickname: 'Theo',
        avatar: 'bear',
        schoolStage: 'ELEMENTARY_1',
      })
      .execute();
    await db
      .insertInto('task')
      .values({
        id: taskId,
        familyId: ids.family,
        categoryId: category.id,
        title: 'Ler um conto',
        icon: 'book-open',
        recurrence: JSON.stringify({ type: 'DAILY' }),
        period: 'NIGHT',
        confirmationLevel: 'TRUST',
        points: 5,
      })
      .execute();
    await db
      .insertInto('taskAssignment')
      .values([
        { taskId, childId: ids.child, familyId: ids.family },
        { taskId, childId: secondChild, familyId: ids.family },
      ])
      .execute();

    const occurrence = (childId: string, day: string, status: string, currentStep = 0) => ({
      familyId: ids.family,
      taskId,
      childId,
      day,
      status,
      currentStep,
      pointsSnapshot: 5,
      titleSnapshot: 'Ler um conto',
    });
    const rows = await db
      .insertInto('occurrence')
      .values([
        occurrence(ids.child, '2026-12-20', 'PENDING'),
        occurrence(secondChild, '2026-12-20', 'PENDING'),
        occurrence(ids.child, '2026-12-21', 'IN_PROGRESS', 1),
        occurrence(ids.child, '2026-12-15', 'APPROVED'),
        occurrence(ids.child, '2026-12-16', 'IN_PROGRESS', 1),
      ])
      .returning(['id', 'childId', 'day', 'status'])
      .execute();
    const idOf = (childId: string, day: string) =>
      rows.find((row) => row.childId === childId && row.day === day)?.id;
    const removedPending = idOf(ids.child, '2026-12-20');
    const removedChild = idOf(secondChild, '2026-12-20');
    const startedLater = idOf(ids.child, '2026-12-21');
    const completed = idOf(ids.child, '2026-12-15');
    const startedToday = idOf(ids.child, '2026-12-16');

    // The guardian moves the task to a one-off date and takes the second child off it.
    await db
      .updateTable('task')
      .set({ recurrence: JSON.stringify({ type: 'ONCE', date: '2026-12-30' }) })
      .where('id', '=', taskId)
      .execute();
    await db
      .deleteFrom('taskAssignment')
      .where('taskId', '=', taskId)
      .where('childId', '=', secondChild)
      .execute();

    const synced = await application.useCases.tasks.syncTaskOccurrences(
      guardianContext('A'),
      taskId,
    );
    expect(synced.success).toBe(true);

    const remaining = await db
      .selectFrom('occurrence')
      .select('id')
      .where('taskId', '=', taskId)
      .execute();
    const kept = new Set(remaining.map((row) => row.id));
    expect(kept.has(removedPending as string)).toBe(false);
    expect(kept.has(removedChild as string)).toBe(false);
    expect(kept.has(startedLater as string)).toBe(true);
    expect(kept.has(completed as string)).toBe(true);
    expect(kept.has(startedToday as string)).toBe(true);

    await db.deleteFrom('task').where('id', '=', taskId).execute();
    await db.deleteFrom('child').where('id', '=', secondChild).execute();
  });
});

describe('Removing occurrences keeps help requests and frees choices (RN-12, RN-35)', () => {
  it('keeps an occurrence with an open help request, and frees the choice of a removed one', async () => {
    const taskId = randomUUID();
    const groupId = randomUUID();
    const category = await db
      .selectFrom('category')
      .select('id')
      .where('familyId', 'is', null)
      .executeTakeFirstOrThrow();
    await db
      .insertInto('choiceGroup')
      .values({ id: groupId, familyId: ids.family, title: 'Escolha da noite' })
      .execute();
    await db
      .insertInto('task')
      .values({
        id: taskId,
        familyId: ids.family,
        categoryId: category.id,
        choiceGroupId: groupId,
        title: 'Desenhar',
        icon: 'palette',
        recurrence: JSON.stringify({ type: 'DAILY' }),
        period: 'NIGHT',
        confirmationLevel: 'TRUST',
        points: 5,
      })
      .execute();
    await db
      .insertInto('taskAssignment')
      .values({ taskId, childId: ids.child, familyId: ids.family })
      .execute();
    const [withHelp, chosen] = await db
      .insertInto('occurrence')
      .values([
        {
          familyId: ids.family,
          taskId,
          childId: ids.child,
          day: '2026-12-20',
          status: 'PENDING',
          pointsSnapshot: 5,
          titleSnapshot: 'Desenhar',
        },
        {
          familyId: ids.family,
          taskId,
          childId: ids.child,
          day: '2026-12-22',
          status: 'PENDING',
          pointsSnapshot: 5,
          titleSnapshot: 'Desenhar',
        },
      ])
      .returning('id')
      .execute();
    await db
      .insertInto('helpRequest')
      .values({
        familyId: ids.family,
        occurrenceId: withHelp?.id as string,
        childId: ids.child,
        status: 'OPEN',
      })
      .execute();
    await db
      .insertInto('dailyChoice')
      .values({
        familyId: ids.family,
        choiceGroupId: groupId,
        childId: ids.child,
        day: '2026-12-22',
        chosenTaskId: taskId,
      })
      .execute();

    await db
      .updateTable('task')
      .set({ recurrence: JSON.stringify({ type: 'ONCE', date: '2026-12-30' }) })
      .where('id', '=', taskId)
      .execute();
    const synced = await application.useCases.tasks.syncTaskOccurrences(
      guardianContext('A'),
      taskId,
    );
    expect(synced.success).toBe(true);

    const helpKept = await db
      .selectFrom('helpRequest')
      .select('id')
      .where('occurrenceId', '=', withHelp?.id as string)
      .execute();
    expect(helpKept).toHaveLength(1);
    const occurrenceKept = await db
      .selectFrom('occurrence')
      .select('id')
      .where('id', '=', withHelp?.id as string)
      .executeTakeFirst();
    expect(occurrenceKept).toBeDefined();
    const removedChoice = await db
      .selectFrom('occurrence')
      .select('id')
      .where('id', '=', chosen?.id as string)
      .executeTakeFirst();
    expect(removedChoice).toBeUndefined();
    const choice = await db
      .selectFrom('dailyChoice')
      .select('chosenTaskId')
      .where('choiceGroupId', '=', groupId)
      .where('childId', '=', ids.child)
      .where('day', '=', '2026-12-22')
      .executeTakeFirst();
    expect(choice).toBeUndefined();

    await db.deleteFrom('task').where('id', '=', taskId).execute();
    await db.deleteFrom('choiceGroup').where('id', '=', groupId).execute();
  });
});

describe('Scheduled jobs (B-07)', () => {
  it('generates occurrences once and closes past days', async () => {
    const first = await application.useCases.jobs.generateOccurrences();
    const second = await application.useCases.jobs.generateOccurrences();
    expect(first.created).toBeGreaterThanOrEqual(11);
    expect(second.created).toBe(0);

    const yesterday = await insertOccurrence({ day: '2026-12-15', status: 'PENDING' });
    const submitted = await insertOccurrence({ day: '2026-12-14', status: 'SUBMITTED' });
    await application.useCases.jobs.closeDay();
    const statuses = await db
      .selectFrom('occurrence')
      .select(['id', 'status'])
      .where('id', 'in', [yesterday, submitted])
      .execute();
    expect(Object.fromEntries(statuses.map((row) => [row.id, row.status]))).toEqual({
      [yesterday]: 'NOT_DONE',
      [submitted]: 'SUBMITTED',
    });
  });
});

describe('Digest claim', () => {
  it('can be claimed once per day and given back', async () => {
    const { alerts } = repositoriesFor(db);
    const claim = () => alerts.markDigestSent(ids.guardianA, ids.family, '2026-01-02');
    expect(await claim()).toBe(true);
    expect(await claim()).toBe(false);
    await alerts.releaseDigest(ids.guardianA, '2026-01-02');
    expect(await claim()).toBe(true);
    await alerts.releaseDigest(ids.guardianA, '2026-01-02');
  });
});

describe('Quiet hours', () => {
  it('reads the family timezone and the window of each guardian', async () => {
    await db
      .updateTable('preferences')
      .set({ quietHoursStart: '21:00', quietHoursEnd: '07:00' })
      .where('guardianId', '=', ids.guardianA)
      .execute();
    const found = await repositoriesFor(db).alerts.guardianQuietHours(ids.family);
    expect(found.timezone).toBe('America/Sao_Paulo');
    expect([...found.quietHours]).toEqual([[ids.guardianA, { start: '21:00', end: '07:00' }]]);
  });
});
