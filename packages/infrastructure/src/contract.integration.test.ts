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
} from '@app/application/testing/contracts';
import { beforeAll, describe, expect, it } from 'vitest';
import { SupabaseFamilyGateway } from './account';
import { SupabaseDigestScheduleRepository } from './alerts';
import { createApiClient } from './api-client';
import { SupabaseChildRepository } from './children';
import { HybridHelpGateway } from './help';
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

// Help requests are written only by the API, so seeding one needs the local service role key.
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

describe.runIf(serviceRoleKey)('help history', () => {
  describeHelpHistoryContract('HybridHelpGateway', async () => {
    const admin = createSupabaseClient({
      url: process.env.SUPABASE_URL as string,
      publishableKey: serviceRoleKey as string,
      persistSession: false,
    });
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
