import { describe, expect, it } from 'vitest';
import { createMemoryStorage, SupabaseAuthGateway, SupabaseFamilyGateway } from './account';
import { SupabaseDigestScheduleRepository, SupabaseNotificationsRepository } from './alerts';
import { createApiClient } from './api-client';
import { SupabaseChildRepository } from './children';
import { HybridConfirmationGateway } from './confirmation';
import { SupabaseMyDayQuery, SupabaseWeeklyPanelQuery } from './dashboard';
import { HybridProgressQuery } from './gamification';
import { HybridHelpGateway } from './help';
import { SupabaseSchoolEventRepository } from './school-calendar';
import { SupabasePreferencesRepository } from './settings';
import { ApiRedemptionGateway, SupabaseBalanceQuery, SupabaseRewardRepository } from './store';
import type { DbClient } from './supabase';
import {
  SupabaseCategoryRepository,
  SupabaseChoiceGroupRepository,
  SupabaseTaskRepository,
} from './tasks';

type Response = { data: unknown; error: unknown };

/** A supabase client whose every query resolves to the same response. */
function client(response: Response, auth: Record<string, unknown> = {}): DbClient {
  const query: unknown = new Proxy(() => undefined, {
    get: (_target, property) =>
      property === 'then'
        ? (resolve: (value: Response) => unknown) => Promise.resolve(response).then(resolve)
        : () => query,
  });
  return {
    from: () => query,
    rpc: () => query,
    storage: { from: () => ({ createSignedUrl: async () => response }) },
    auth: {
      getUser: async () => ({ data: { user: { id: 'user-1' } }, error: null }),
      ...auth,
    },
  } as unknown as DbClient;
}

const offline = () => client({ data: null, error: { code: '', message: 'fetch failed' } });
const noRows = () => client({ data: [], error: null });

const api = createApiClient({
  baseUrl: 'http://api.invalid',
  getAccessToken: () => undefined,
  fetch: () => Promise.reject(new Error('offline')),
});

const child = {
  id: 'c',
  familyId: 'f',
  nickname: 'Lia',
  avatar: 'fox',
  schoolStage: 'X',
  archived: false,
};
const reward = { id: 'r', familyId: 'f', title: 'T', icon: 'i', cost: 1, archived: false };
const event = {
  id: 'e',
  familyId: 'f',
  childId: 'c',
  type: 'EXAM' as const,
  title: 'T',
  day: '2030-01-01',
};
const profile = { profileId: 'c', profileType: 'CHILD' as const };
const preferences = {
  theme: 'light' as const,
  contrast: 'standard' as const,
  fontFamily: 'default' as const,
  fontLevel: 1 as const,
  complexity: 'standard' as const,
  reducedMotion: false,
  sounds: true,
  readAloud: false,
  hideClock: false,
  defaultSupport: 'FULL' as const,
  quietHours: null,
};
const range = { from: '2030-01-01', to: '2030-01-07' };

const operations: [string, () => Promise<unknown>][] = [
  ['children list', () => new SupabaseChildRepository(offline()).list()],
  ['children get', () => new SupabaseChildRepository(offline()).get('c')],
  ['children save', () => new SupabaseChildRepository(offline()).save(child)],
  ['tasks list', () => new SupabaseTaskRepository(offline()).list()],
  ['tasks get', () => new SupabaseTaskRepository(offline()).get('t')],
  [
    'tasks save',
    () =>
      new SupabaseTaskRepository(offline()).save(
        {
          id: 't',
          familyId: 'f',
          categoryId: 'k',
          title: 'T',
          icon: 'i',
          recurrence: { type: 'DAILY' },
          period: 'MORNING',
          confirmationLevel: 'TRUST',
          points: 1 as never,
          freeOrder: false,
          archived: false,
          supportLevel: 'FULL',
        },
        ['c'],
      ),
  ],
  ['rewards list', () => new SupabaseRewardRepository(offline()).list()],
  ['rewards get', () => new SupabaseRewardRepository(offline()).get('r')],
  ['rewards save', () => new SupabaseRewardRepository(offline()).save(reward)],
  ['balance', () => new SupabaseBalanceQuery(offline()).balance('c')],
  ['redemptions list', () => new ApiRedemptionGateway(api, offline()).list({})],
  ['events list', () => new SupabaseSchoolEventRepository(offline()).list(range)],
  ['events get', () => new SupabaseSchoolEventRepository(offline()).get('e')],
  ['events save', () => new SupabaseSchoolEventRepository(offline()).save(event)],
  ['events delete', () => new SupabaseSchoolEventRepository(offline()).delete('e')],
  ['notifications list', () => new SupabaseNotificationsRepository(offline()).list(5)],
  ['notifications markRead', () => new SupabaseNotificationsRepository(offline()).markRead('n')],
  ['confirmation queue', () => new HybridConfirmationGateway(offline(), api).queue()],
  ['my day', () => new SupabaseMyDayQuery(offline()).items('c', '2030-01-01')],
  [
    'weekly panel',
    () => new SupabaseWeeklyPanelQuery(offline()).occurrences('c', range.from, range.to),
  ],
  ['guardians', () => new SupabaseFamilyGateway(offline()).listGuardians()],
  ['paired child', () => new SupabaseFamilyGateway(offline()).currentPairedChild()],
  ['open help requests', () => new HybridHelpGateway(api, offline()).listActive()],
  [
    'help history',
    () => new HybridHelpGateway(api, offline()).listByDay({ childId: 'c', ...range }),
  ],
  ['current guardian', () => new SupabaseFamilyGateway(offline()).currentGuardian()],
  ['categories list', () => new SupabaseCategoryRepository(offline()).list()],
  [
    'choice group create',
    () =>
      new SupabaseChoiceGroupRepository(offline()).create({
        id: 'g',
        familyId: 'f',
        title: 'T',
        taskIds: ['a', 'b'],
      }),
  ],
  ['digest time get', () => new SupabaseDigestScheduleRepository(offline()).get()],
  ['digest time save', () => new SupabaseDigestScheduleRepository(offline()).save('18:00')],
  ['preferences get', () => new SupabasePreferencesRepository(offline()).get(profile)],
  [
    'preferences save',
    () => new SupabasePreferencesRepository(offline()).save(profile, preferences),
  ],
];

describe('Supabase adapters surface remote errors', () => {
  it.each(operations)('%s', async (_name, run) => {
    expect(await run()).toMatchObject({ success: false, error: { code: 'REMOTE_ERROR' } });
  });
});

describe('Writes that reach no row are failures', () => {
  it.each<[string, () => Promise<unknown>]>([
    ['children save', () => new SupabaseChildRepository(noRows()).save(child)],
    ['events save', () => new SupabaseSchoolEventRepository(noRows()).save(event)],
    ['events delete', () => new SupabaseSchoolEventRepository(noRows()).delete('e')],
    ['notifications markRead', () => new SupabaseNotificationsRepository(noRows()).markRead('n')],
    [
      'preferences save',
      () => new SupabasePreferencesRepository(noRows()).save(profile, preferences),
    ],
  ])('%s', async (_name, run) => {
    expect(await run()).toMatchObject({ success: false, error: { code: 'NOT_FOUND' } });
  });
});

describe('API backed reads', () => {
  const empty = () => client({ data: [], error: null });

  it('does not report an unreachable API as no progress', async () => {
    const progress = new HybridProgressQuery(empty(), api);
    for (const result of [await progress.progress('c'), await progress.statement('c', 5)]) {
      expect(result).toMatchObject({ success: false, error: { code: 'NETWORK_ERROR' } });
    }
  });

  it('flags a submission whose photo cannot be signed, keeping the rest of the queue', async () => {
    const row = { occurrence_id: 'o', evidence_path: 'f/c/o.jpg' };
    const supabase = client({ data: [row], error: null });
    Object.assign(supabase, {
      storage: {
        from: () => ({ createSignedUrl: async () => ({ data: null, error: { message: 'x' } }) }),
      },
    });
    const result = await new HybridConfirmationGateway(supabase, api).queue();
    expect(result).toMatchObject({
      success: true,
      data: [{ occurrenceId: 'o', evidenceUnavailable: true }],
    });
  });
});

describe('Session reads', () => {
  const withUser = (name: string, status: number) =>
    client(
      { data: null, error: null },
      { getUser: async () => ({ data: { user: null }, error: { name, status, message: name } }) },
    );

  it('treats a missing or refused session as signed out', async () => {
    for (const supabase of [
      withUser('AuthSessionMissingError', 400),
      withUser('AuthApiError', 403),
    ]) {
      expect(await new SupabaseAuthGateway(supabase, createMemoryStorage()).currentUser()).toEqual({
        success: true,
        data: undefined,
      });
    }
  });

  it('does not treat an unreachable auth server as signed out', async () => {
    const supabase = withUser('AuthRetryableFetchError', 0);
    expect(
      await new SupabaseAuthGateway(supabase, createMemoryStorage()).currentUser(),
    ).toMatchObject({ success: false });
  });

  it('surfaces a sign-out failure', async () => {
    const supabase = client(
      { data: null, error: null },
      { signOut: async () => ({ error: { message: 'offline' } }) },
    );
    expect(await new SupabaseAuthGateway(supabase, createMemoryStorage()).signOut()).toMatchObject({
      success: false,
    });
  });
});
