import { createUseCases, type Ports } from '@app/application/testing';
import { ApiAccountGateway } from './account';
import { SupabaseAuthGateway } from './account';
import { SupabaseFamilyGateway } from './account';
import { createActiveChildHeader } from './account';
import {
  createRuntimeDependencies,
  LocalActiveChildStore,
  LocalRecoverySessionStore,
  LocalPreferencesCache,
  type KeyValueStorage,
} from './account';
import { RealtimeFamilyEventsChannel } from './alerts';
import { SupabaseDigestScheduleRepository, SupabaseNotificationsRepository } from './alerts';
import { ApiPushRegistrationGateway } from './alerts';
import { createApiClient, type ApiClient } from './api-client';
import { SupabaseChildRepository } from './children';
import { HybridConfirmationGateway } from './confirmation';
import { SupabaseMyDayQuery, SupabaseWeeklyPanelQuery } from './dashboard';
import { HybridProgressQuery } from './gamification';
import { HybridHelpGateway } from './help';
import { SupabaseSchoolEventRepository } from './school-calendar';
import { SupabasePreferencesRepository } from './settings';
import { SupabaseBalanceQuery, ApiRedemptionGateway } from './store';
import { SupabaseRewardRepository } from './store';
import { createSupabaseClient, type DbClient } from './supabase';
import { SupabaseEvidenceUploader } from './tasks';
import { ApiOccurrenceCommandGateway } from './tasks';
import {
  SupabaseCategoryRepository,
  SupabaseChoiceGroupRepository,
  SupabaseTaskRepository,
} from './tasks';

export interface RemotePortsOptions {
  supabase: DbClient;
  api: ApiClient;
  storage: KeyValueStorage;
}

export function createRemotePorts(options: RemotePortsOptions): Ports {
  const { supabase, api } = options;
  const { storage } = options;
  const runtime = createRuntimeDependencies();
  return {
    auth: new SupabaseAuthGateway(supabase, storage),
    families: new SupabaseFamilyGateway(supabase),
    account: new ApiAccountGateway(api),
    activeChild: new LocalActiveChildStore(storage),
    recovery: new LocalRecoverySessionStore(storage),
    childRepository: new SupabaseChildRepository(supabase),
    taskRepository: new SupabaseTaskRepository(supabase),
    commands: new ApiOccurrenceCommandGateway(api),
    uploader: new SupabaseEvidenceUploader(supabase),
    confirmations: new HybridConfirmationGateway(supabase, api),
    myDay: new SupabaseMyDayQuery(supabase),
    weeklyPanel: new SupabaseWeeklyPanelQuery(supabase),
    progress: new HybridProgressQuery(supabase, api),
    balances: new SupabaseBalanceQuery(supabase),
    rewardRepository: new SupabaseRewardRepository(supabase),
    redemptionGateway: new ApiRedemptionGateway(api, supabase),
    schoolEventRepository: new SupabaseSchoolEventRepository(supabase),
    help: new HybridHelpGateway(api, supabase),
    familyEvents: new RealtimeFamilyEventsChannel(supabase),
    notificationsRepository: new SupabaseNotificationsRepository(supabase),
    pushRegistration: new ApiPushRegistrationGateway(api),
    preferencesRepository: new SupabasePreferencesRepository(supabase),
    preferencesCache: new LocalPreferencesCache(storage),
    categoryRepository: new SupabaseCategoryRepository(supabase),
    choiceGroupRepository: new SupabaseChoiceGroupRepository(supabase),
    digestSchedule: new SupabaseDigestScheduleRepository(supabase),
    ...runtime,
  };
}

export interface InfrastructureOptions {
  supabaseUrl: string;
  supabasePublishableKey: string;
  apiUrl: string;
  storage: KeyValueStorage;
  persistSession?: boolean;
}

export function createInfrastructure(options: InfrastructureOptions) {
  const { storage } = options;
  const supabase = createSupabaseClient({
    url: options.supabaseUrl,
    publishableKey: options.supabasePublishableKey,
    storage,
    ...(options.persistSession !== undefined ? { persistSession: options.persistSession } : {}),
  });
  const activeChild = new LocalActiveChildStore(storage);
  const api = createApiClient({
    baseUrl: options.apiUrl,
    getAccessToken: async () => (await supabase.auth.getSession()).data.session?.access_token,
    getActiveChildId: createActiveChildHeader({
      supabase,
      families: new SupabaseFamilyGateway(supabase),
      activeChild,
    }),
  });
  const ports = createRemotePorts({ supabase, api, storage });
  return { supabase, api, ports, useCases: createUseCases(ports) };
}

export { createSupabaseClient, type DbClient, type SupabaseOptions } from './supabase';
export { createApiClient, type ApiClient, type ApiClientOptions } from './api-client';
export { remoteError } from './supabase/errors';
export {
  createMemoryStorage,
  createRuntimeDependencies,
  LocalActiveChildStore,
  LocalRecoverySessionStore,
  LocalPreferencesCache,
  type KeyValueStorage,
} from './account/device-stores';
export { SupabaseAuthGateway } from './account';
export { SupabaseFamilyGateway } from './account';
export { ApiAccountGateway } from './account';
export { SupabaseChildRepository } from './children';
export { SupabaseTaskRepository } from './tasks';
export { SupabaseCategoryRepository, SupabaseChoiceGroupRepository } from './tasks';
export { ApiOccurrenceCommandGateway } from './tasks';
export { SupabaseEvidenceUploader } from './tasks';
export { HybridConfirmationGateway } from './confirmation';
export { SupabaseMyDayQuery, SupabaseWeeklyPanelQuery } from './dashboard';
export { HybridProgressQuery } from './gamification';
export { SupabaseRewardRepository } from './store';
export { ApiRedemptionGateway, SupabaseBalanceQuery } from './store';
export { SupabaseSchoolEventRepository } from './school-calendar';
export { HybridHelpGateway } from './help';
export { RealtimeFamilyEventsChannel } from './alerts';
export { SupabaseNotificationsRepository, SupabaseDigestScheduleRepository } from './alerts';
export { ApiPushRegistrationGateway } from './alerts';
export { SupabasePreferencesRepository } from './settings';
