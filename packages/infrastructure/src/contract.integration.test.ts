import {
  describeChildRepositoryContract,
  describePreferencesRepositoryContract,
  describeRewardRepositoryContract,
  describeSchoolEventRepositoryContract,
  describeTaskRepositoryContract,
} from '@app/application/testing/contracts';
import { beforeAll, describe, expect, it } from 'vitest';
import { SupabaseChildRepository } from './children';
import { SupabasePreferencesRepository } from './settings';
import { SupabaseRewardRepository } from './store';
import { SupabaseSchoolEventRepository } from './school-calendar';
import { createSupabaseClient, type DbClient } from './supabase';
import { SupabaseTaskRepository } from './tasks';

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
