import { createClient } from '@supabase/supabase-js';
import {
  createAccountRepository,
  createAccountUseCases,
  type AccountRepository,
} from './modules/account';
import {
  createAlertsRepository,
  createAlertsUseCases,
  createExpoPushGateway,
  type AlertsRepository,
  type PushGateway,
} from './modules/alerts';
import {
  createApprovalsRepository,
  createConfirmationUseCases,
  type ApprovalsRepository,
} from './modules/confirmation';
import {
  createGamificationRepository,
  createGamificationUseCases,
  type GamificationRepository,
} from './modules/gamification';
import { createHelpRepository, createHelpUseCases, type HelpRepository } from './modules/help';
import { createJobsRepository, createJobsUseCases, type JobsRepository } from './modules/jobs';
import { createStoreRepository, createStoreUseCases, type StoreRepository } from './modules/store';
import { createTasksRepository, createTasksUseCases, type TasksRepository } from './modules/tasks';
import { createSupabaseTokenVerifier, type TokenVerifier } from './plugins/auth';
import type { IdempotencyStore } from './plugins/idempotency';
import { createSupabaseAuthAdmin, type AuthAdmin } from './shared/auth-admin';
import { systemClock, type Clock } from './shared/clock';
import { createDatabase, kyselyUnitOfWork, type DbExecutor, type UnitOfWork } from './shared/db';
import type { Env } from './shared/env';
import { InMemoryEventBus } from './shared/events';
import { createKyselyIdempotencyStore } from './shared/idempotency-store';
import { createSupabaseStorageGateway, type StorageGateway } from './shared/storage';

export interface Repositories {
  account: AccountRepository;
  tasks: TasksRepository;
  approvals: ApprovalsRepository;
  gamification: GamificationRepository;
  store: StoreRepository;
  help: HelpRepository;
  alerts: AlertsRepository;
  jobs: JobsRepository;
}

export interface ApplicationPorts {
  uow: UnitOfWork<Repositories>;
  verifier: TokenVerifier;
  idempotency: IdempotencyStore;
  storage: StorageGateway;
  authAdmin: AuthAdmin;
  push: PushGateway;
  clock?: Clock;
  onEventError?: (error: unknown, name: string) => void;
}

export function createApplication(
  ports: ApplicationPorts,
  env: Pick<Env, 'PUBLIC_WEB_URL' | 'JOBS_SECRET'>,
) {
  const clock = ports.clock ?? systemClock;
  const events = new InMemoryEventBus(ports.onEventError);
  const { uow } = ports;

  const gamification = createGamificationUseCases(uow.read.gamification);
  const alerts = createAlertsUseCases({
    repository: uow.read.alerts,
    push: ports.push,
    clock,
    onError: (error, context) => ports.onEventError?.(error, context),
  });
  const useCases = {
    account: createAccountUseCases({
      uow,
      clock,
      storage: ports.storage,
      authAdmin: ports.authAdmin,
      publicWebUrl: env.PUBLIC_WEB_URL,
    }),
    tasks: createTasksUseCases({ uow, clock, events, storage: ports.storage }),
    confirmation: createConfirmationUseCases({ uow, clock, events }),
    gamification,
    store: createStoreUseCases({ uow, clock, events }),
    help: createHelpUseCases({ uow, clock, events }),
    alerts,
    jobs: createJobsUseCases({ uow, clock, storage: ports.storage, alerts }),
  };

  events.subscribe('OccurrenceApproved', async (event) => {
    await gamification.awardAchievements(event);
  });
  events.subscribe('OccurrenceApproved', (event) => alerts.onOccurrenceDecided('APPROVED', event));
  events.subscribe('OccurrenceReturned', (event) => alerts.onOccurrenceDecided('RETURNED', event));
  events.subscribe('HelpRequested', (event) => alerts.onHelpRequested(event));
  events.subscribe('HelpAnswered', (event) => alerts.onHelpAnswered(event));

  return {
    useCases,
    events,
    verifier: ports.verifier,
    idempotency: ports.idempotency,
    resolver: {
      resolve: (token: { userId: string; isAnonymous: boolean }) =>
        uow.read.account.resolveActor(token.userId, token.isAnonymous),
      isChildOfFamily: (childId: string, familyId: string) =>
        uow.read.account.isChildOfFamily(childId, familyId),
    },
    jobsSecret: env.JOBS_SECRET,
  };
}

export type Application = ReturnType<typeof createApplication>;

export function repositoriesFor(executor: DbExecutor): Repositories {
  return {
    account: createAccountRepository(executor),
    tasks: createTasksRepository(executor),
    approvals: createApprovalsRepository(executor),
    gamification: createGamificationRepository(executor),
    store: createStoreRepository(executor),
    help: createHelpRepository(executor),
    alerts: createAlertsRepository(executor),
    jobs: createJobsRepository(executor),
  };
}

export function createProductionApplication(
  env: Env,
  logError: (error: unknown, context: string) => void,
) {
  if (!env.DATABASE_URL || !env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error('DATABASE_URL, SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required');
  }
  const db = createDatabase(env.DATABASE_URL);
  const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const application = createApplication(
    {
      uow: kyselyUnitOfWork(db, repositoriesFor),
      verifier: createSupabaseTokenVerifier({
        supabaseUrl: env.SUPABASE_URL,
        jwtSecret: env.SUPABASE_JWT_SECRET,
      }),
      idempotency: createKyselyIdempotencyStore(db),
      storage: createSupabaseStorageGateway(supabase, env.EVIDENCE_BUCKET),
      authAdmin: createSupabaseAuthAdmin(supabase),
      push: createExpoPushGateway({
        accessToken: env.EXPO_ACCESS_TOKEN,
        onError: (error) => logError(error, 'push'),
      }),
      onEventError: (error, name) => logError(error, `event:${name}`),
    },
    env,
  );
  return { application, close: () => db.destroy() };
}
