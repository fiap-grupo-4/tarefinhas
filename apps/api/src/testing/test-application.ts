import type { FastifyInstance } from 'fastify';
import { createApplication, type Repositories } from '../application';
import { InMemoryAccountRepository } from '../modules/account';
import { InMemoryAlertsRepository, InMemoryPushGateway } from '../modules/alerts';
import { InMemoryApprovalsRepository } from '../modules/confirmation';
import { InMemoryGamificationRepository } from '../modules/gamification';
import { InMemoryHelpRepository } from '../modules/help';
import type { JobsRepository } from '../modules/jobs';
import { InMemoryStoreRepository } from '../modules/store';
import { InMemoryTasksRepository } from '../modules/tasks';
import { InMemoryIdempotencyStore } from '../plugins/idempotency';
import type { TokenVerifier } from '../plugins/auth';
import { buildServer } from '../server';
import { InMemoryAuthAdmin } from '../shared/auth-admin';
import { fixedClock } from '../shared/clock';
import { inMemoryUnitOfWork } from '../shared/db';
import { envSchema, type Env } from '../shared/env';
import { ApiError } from '../shared/http-error';
import { InMemoryStorageGateway } from '../shared/storage';

export const ids = {
  familyA: '0a000000-0000-4000-8000-000000000001',
  familyB: '0b000000-0000-4000-8000-000000000001',
  guardianA: '0a000000-0000-4000-8000-000000000011',
  guardianB: '0b000000-0000-4000-8000-000000000011',
  guardianUserA: '0a000000-0000-4000-8000-000000000021',
  guardianUserB: '0b000000-0000-4000-8000-000000000021',
  childA: '0a000000-0000-4000-8000-000000000031',
  childB: '0b000000-0000-4000-8000-000000000031',
  deviceUserA: '0a000000-0000-4000-8000-000000000041',
  anonymousUser: '0c000000-0000-4000-8000-000000000001',
  newUser: '0c000000-0000-4000-8000-000000000002',
  task: '0a000000-0000-4000-8000-000000000051',
  occurrence: '0a000000-0000-4000-8000-000000000061',
  skill: '0a000000-0000-4000-8000-000000000071',
} as const;

export const now = new Date('2026-12-16T15:00:00.000Z');
export const today = '2026-12-16';

export class EmptyJobsRepository implements JobsRepository {
  async listFamilies() {
    return [];
  }
  async activeTasks() {
    return [];
  }
  async assignments() {
    return [];
  }
  async archivedChildIds() {
    return [];
  }
  async existingOccurrences() {
    return [];
  }
  async closeDaysBefore() {
    return { hidden: 0, notDone: 0 };
  }
}

export function testEnv(overrides: Partial<Record<keyof Env, string>> = {}): Env {
  return envSchema.parse({
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    JOBS_SECRET: 'jobs-secret-for-tests',
    ...overrides,
  });
}

export const tokenVerifier: TokenVerifier = {
  async verify(token) {
    const [kind, userId] = token.split(':');
    if (!userId || (kind !== 'user' && kind !== 'anon'))
      throw ApiError.unauthorized('Invalid session token');
    return { userId, isAnonymous: kind === 'anon' };
  },
};

export function createTestContext(options: { jobs?: JobsRepository } = {}) {
  const repositories = {
    account: new InMemoryAccountRepository(),
    tasks: new InMemoryTasksRepository(),
    approvals: new InMemoryApprovalsRepository(),
    gamification: new InMemoryGamificationRepository(),
    store: new InMemoryStoreRepository(),
    help: new InMemoryHelpRepository(),
    alerts: new InMemoryAlertsRepository(),
    jobs: options.jobs ?? new EmptyJobsRepository(),
  };
  const ports = {
    storage: new InMemoryStorageGateway(),
    authAdmin: new InMemoryAuthAdmin(),
    push: new InMemoryPushGateway(),
    idempotency: new InMemoryIdempotencyStore(),
  };
  const eventErrors: unknown[] = [];
  const env = testEnv();
  const application = createApplication(
    {
      uow: inMemoryUnitOfWork<Repositories>(repositories),
      verifier: tokenVerifier,
      clock: fixedClock(now),
      onEventError: (error) => eventErrors.push(error),
      ...ports,
    },
    env,
  );

  repositories.account.guardians.push(
    { id: ids.guardianA, familyId: ids.familyA, authUserId: ids.guardianUserA, displayName: 'Ana' },
    { id: ids.guardianB, familyId: ids.familyB, authUserId: ids.guardianUserB, displayName: 'Bia' },
  );
  repositories.account.children.set(ids.childA, {
    id: ids.childA,
    familyId: ids.familyA,
    nickname: 'Lia',
    avatar: 'fox',
    archived: false,
  });
  repositories.account.children.set(ids.childB, {
    id: ids.childB,
    familyId: ids.familyB,
    nickname: 'Davi',
    avatar: 'cat',
    archived: false,
  });
  repositories.account.devices.push({
    id: 'device-a',
    familyId: ids.familyA,
    childId: ids.childA,
    authUserId: ids.deviceUserA,
  });
  repositories.alerts.guardians.push(
    { id: ids.guardianA, familyId: ids.familyA, displayName: 'Ana' },
    { id: ids.guardianB, familyId: ids.familyB, displayName: 'Bia' },
  );
  repositories.alerts.children.set(ids.childA, 'Lia');

  return { application, repositories, ports, env, eventErrors };
}

export type TestContext = ReturnType<typeof createTestContext>;

export async function createTestServer(context: TestContext = createTestContext()): Promise<{
  app: FastifyInstance;
  context: TestContext;
}> {
  const app = await buildServer({ env: context.env, application: context.application });
  return { app, context };
}

export const auth = {
  guardianA: { authorization: `Bearer user:${ids.guardianUserA}` },
  guardianB: { authorization: `Bearer user:${ids.guardianUserB}` },
  childModeA: {
    authorization: `Bearer user:${ids.guardianUserA}`,
    'x-active-child-id': ids.childA,
  },
  deviceA: { authorization: `Bearer user:${ids.deviceUserA}` },
  anonymous: { authorization: `Bearer anon:${ids.anonymousUser}` },
  newUser: { authorization: `Bearer user:${ids.newUser}` },
};

export function seedOccurrence(
  context: TestContext,
  overrides: Partial<Parameters<InMemoryTasksRepository['occurrences']['set']>[1]> = {},
) {
  const occurrence = {
    id: ids.occurrence,
    familyId: ids.familyA,
    childId: ids.childA,
    taskId: ids.task,
    day: today,
    status: 'PENDING' as const,
    currentStep: 0,
    position: 0,
    evidencePath: undefined,
    pointsSnapshot: 10,
    titleSnapshot: 'Arrumar a mochila',
    helpRequested: false,
    confirmationLevel: 'GUARDIAN' as const,
    stepCount: 0,
    skillId: ids.skill,
    period: 'MORNING' as const,
    freeOrder: false,
    ...overrides,
  };
  context.repositories.tasks.occurrences.set(occurrence.id, occurrence);
  context.repositories.alerts.titles.set(occurrence.id, occurrence.titleSnapshot);
  return occurrence;
}
