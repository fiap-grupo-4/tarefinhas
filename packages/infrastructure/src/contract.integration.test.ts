import {
  describeCategoryRepositoryContract,
  describeChildRepositoryContract,
  describeChoiceGroupRepositoryContract,
  describeCurrentGuardianContract,
  describeDigestScheduleContract,
  describeHelpHistoryContract,
  describePreferencesRepositoryContract,
  describeRewardRepositoryContract,
  describeTaskAtomicityContract,
  describeTaskVersionContract,
  describeSchoolEventRepositoryContract,
  describeTaskRepositoryContract,
  describeWeeklyPanelContract,
} from '@app/application/testing/contracts';
import { beforeAll, describe, expect, it } from 'vitest';
import type { Points } from '@app/domain';
import { SupabaseFamilyGateway } from './account';
import { SupabaseDigestScheduleRepository } from './alerts';
import { createApiClient } from './api-client';
import { SupabaseChildRepository } from './children';
import { HybridHelpGateway } from './help';
import { SupabaseWeeklyPanelQuery } from './dashboard';
import { SupabasePreferencesRepository } from './settings';
import { SupabaseRewardRepository } from './store';
import { SupabaseSchoolEventRepository } from './school-calendar';
import { createSupabaseClient, type DbClient } from './supabase';
import {
  SupabaseCategoryRepository,
  SupabaseChoiceGroupRepository,
  SupabaseTaskRepository,
} from './tasks';

declare const process: { env: Record<string, string | undefined> };

const supabase = createSupabaseClient({
  url: process.env.SUPABASE_URL as string,
  publishableKey: process.env.SUPABASE_PUBLISHABLE_KEY as string,
  persistSession: false,
});

interface Fixture {
  supabase: DbClient;
  familyId: string;
  guardianId: string;
  childIds: string[];
  categoryId: string;
}

let fixture: Fixture;

beforeAll(async () => {
  const { error } = await supabase.auth.signInWithPassword({
    email: 'ana@demo.dev',
    password: 'demo1234',
  });
  if (error)
    throw new Error(`Seeded guardian sign-in failed: ${error.message}. Run pnpm db:reset first.`);

  const { data: auth } = await supabase.auth.getUser();
  const { data: guardian } = await supabase
    .from('guardian')
    .select('id, family_id')
    .eq('auth_user_id', auth.user?.id ?? '')
    .single();
  const { data: children } = await supabase.from('child').select('id').order('nickname');
  const { data: categories } = await supabase.from('category').select('id').limit(1);
  const category = categories?.[0];
  if (!guardian || !children?.length || !category) throw new Error('Seed data is missing');

  fixture = {
    supabase,
    familyId: guardian.family_id,
    guardianId: guardian.id,
    childIds: children.map((child) => child.id),
    categoryId: category.id,
  };
});

const context = () =>
  Promise.resolve({
    familyId: fixture.familyId,
    guardianId: fixture.guardianId,
    childIds: fixture.childIds,
    categoryId: fixture.categoryId,
  });

describe('infrastructure smoke', () => {
  it('sees the seeded family through RLS', () => {
    expect(fixture.childIds.length).toBeGreaterThanOrEqual(2);
  });
});

describeChildRepositoryContract('SupabaseChildRepository', async () => ({
  repository: new SupabaseChildRepository(fixture.supabase),
  ...(await context()),
}));

describeTaskRepositoryContract('SupabaseTaskRepository', async () => ({
  repository: new SupabaseTaskRepository(fixture.supabase),
  ...(await context()),
}));

describeRewardRepositoryContract('SupabaseRewardRepository', async () => ({
  repository: new SupabaseRewardRepository(fixture.supabase),
  ...(await context()),
}));

describeSchoolEventRepositoryContract('SupabaseSchoolEventRepository', async () => ({
  repository: new SupabaseSchoolEventRepository(fixture.supabase),
  ...(await context()),
}));

describePreferencesRepositoryContract('SupabasePreferencesRepository', async () => ({
  repository: new SupabasePreferencesRepository(fixture.supabase),
  ...(await context()),
}));

describeCurrentGuardianContract('SupabaseFamilyGateway', async () => ({
  repository: new SupabaseFamilyGateway(fixture.supabase),
  ...(await context()),
}));

describeCategoryRepositoryContract('SupabaseCategoryRepository', async () => ({
  repository: new SupabaseCategoryRepository(fixture.supabase),
  ...(await context()),
}));

describeChoiceGroupRepositoryContract('SupabaseChoiceGroupRepository', async () => ({
  repository: new SupabaseChoiceGroupRepository(fixture.supabase),
  tasks: new SupabaseTaskRepository(fixture.supabase),
  ...(await context()),
}));

describeTaskVersionContract('SupabaseTaskRepository', async () => ({
  repository: new SupabaseTaskRepository(fixture.supabase),
  ...(await context()),
}));

describeDigestScheduleContract('SupabaseDigestScheduleRepository', async () => ({
  repository: new SupabaseDigestScheduleRepository(fixture.supabase),
  ...(await context()),
}));

// Some fixtures are written only by the API, so seeding them needs the local service role key.
function adminClient() {
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceRoleKey) {
    throw new Error(
      'SUPABASE_SERVICE_ROLE_KEY is required: take SERVICE_ROLE_KEY from `supabase status -o env`',
    );
  }
  return createSupabaseClient({
    url: process.env.SUPABASE_URL as string,
    publishableKey: serviceRoleKey,
    persistSession: false,
  });
}

describe('paired child device', () => {
  it('knows its child until the pairing is revoked', async () => {
    const device = createSupabaseClient({
      url: process.env.SUPABASE_URL as string,
      publishableKey: process.env.SUPABASE_PUBLISHABLE_KEY as string,
      persistSession: false,
    });
    const families = new SupabaseFamilyGateway(device);
    const session = await device.auth.signInAnonymously();
    const userId = session.data.user?.id as string;
    expect(await families.currentPairedChild()).toEqual({ success: true, data: undefined });

    const admin = adminClient();
    // Other contracts leave archived children behind, and those cannot be paired.
    const active = await fixture.supabase.from('child').select('id').eq('archived', false).limit(1);
    const childId = active.data?.[0]?.id as string;
    const paired = await admin
      .from('child_device')
      .insert({ family_id: fixture.familyId, child_id: childId, auth_user_id: userId });
    expect(paired.error).toBeNull();
    expect(await families.currentPairedChild()).toEqual({ success: true, data: { childId } });

    await admin
      .from('child_device')
      .update({ revoked_at: new Date().toISOString() })
      .eq('auth_user_id', userId);
    expect(await families.currentPairedChild()).toEqual({ success: true, data: undefined });
  });
});

describe('help history', () => {
  describeHelpHistoryContract('HybridHelpGateway', async () => {
    const admin = adminClient();
    const childId = fixture.childIds[0] as string;
    const tasks = new SupabaseTaskRepository(fixture.supabase);
    const listed = await tasks.list();
    const task = listed.success ? listed.data[0]?.task : undefined;
    const day = '2040-03-15';
    const occurrence = await admin
      .from('occurrence')
      .upsert(
        {
          family_id: fixture.familyId,
          task_id: task?.id ?? '',
          child_id: childId,
          day,
          points_snapshot: 0,
          title_snapshot: 'Contrato de ajuda',
        },
        { onConflict: 'task_id,child_id,day' },
      )
      .select('id')
      .single();
    if (!occurrence.data) throw new Error(occurrence.error.message);
    await admin.from('help_request').delete().eq('occurrence_id', occurrence.data.id);
    const request = await admin
      .from('help_request')
      .insert({ family_id: fixture.familyId, occurrence_id: occurrence.data.id, child_id: childId })
      .select('id')
      .single();
    if (!request.data) throw new Error(request.error.message);
    const api = createApiClient({
      baseUrl: 'http://unused.invalid',
      getAccessToken: async () => undefined,
      getActiveChildId: async () => undefined,
    });
    return {
      repository: new HybridHelpGateway(api, fixture.supabase),
      seeded: { helpRequestId: request.data.id, childId, day },
    };
  });
});

describeTaskAtomicityContract('SupabaseTaskRepository', async () => ({
  repository: new SupabaseTaskRepository(fixture.supabase),
  ...(await context()),
}));

describeWeeklyPanelContract('SupabaseWeeklyPanelQuery', async () => {
  const admin = adminClient();
  const childId = fixture.childIds[0] as string;
  // A day of its own: nothing else of the seed is pending on it.
  const day = '2041-05-12';
  const randomId = () =>
    (globalThis as unknown as { crypto: { randomUUID(): string } }).crypto.randomUUID();
  const groupId = randomId();
  const alternatives = [randomId(), randomId()] as const;
  const tasks = new SupabaseTaskRepository(fixture.supabase);

  // Rows of an earlier run on this day would be counted again, so the day is cleared first.
  for (const table of ['daily_choice', 'occurrence', 'school_event'] as const) {
    const cleared = await admin.from(table).delete().eq('child_id', childId).eq('day', day);
    if (cleared.error) throw new Error(cleared.error.message);
  }
  for (const taskId of alternatives) {
    const saved = await tasks.save(
      {
        id: taskId,
        familyId: fixture.familyId,
        categoryId: fixture.categoryId,
        title: 'Alternativa do painel',
        icon: 'gift',
        recurrence: { type: 'DAILY' },
        period: 'NIGHT',
        confirmationLevel: 'TRUST',
        points: 5 as Points,
        freeOrder: false,
        archived: false,
        supportLevel: 'FULL',
      },
      [childId],
    );
    expect(saved.success).toBe(true);
  }
  const created = await new SupabaseChoiceGroupRepository(fixture.supabase).create({
    id: groupId,
    familyId: fixture.familyId,
    title: 'Escolha do painel',
    taskIds: [...alternatives],
  });
  expect(created.success).toBe(true);
  for (const taskId of alternatives) {
    const occurrence = await admin.from('occurrence').upsert(
      {
        family_id: fixture.familyId,
        task_id: taskId,
        child_id: childId,
        day,
        points_snapshot: 5,
        title_snapshot: 'Alternativa do painel',
        status: 'PENDING',
      },
      { onConflict: 'task_id,child_id,day' },
    );
    if (occurrence.error) throw new Error(occurrence.error.message);
  }
  // A school event is not an occurrence and must not be counted as one.
  const event = await admin.from('school_event').insert({
    family_id: fixture.familyId,
    child_id: childId,
    type: 'EVENT',
    title: 'Evento do painel',
    day,
  });
  if (event.error) throw new Error(event.error.message);

  return {
    panel: new SupabaseWeeklyPanelQuery(fixture.supabase),
    childId,
    day,
    pendingBeforeChoice: alternatives.length,
    chooseFirst: async () => {
      const chosen = await admin.from('daily_choice').upsert(
        {
          family_id: fixture.familyId,
          choice_group_id: groupId,
          child_id: childId,
          day,
          chosen_task_id: alternatives[0],
        },
        { onConflict: 'choice_group_id,child_id,day' },
      );
      if (chosen.error) throw new Error(chosen.error.message);
    },
  };
});
