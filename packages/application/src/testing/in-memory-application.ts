import {
  AcceptInvite,
  CancelInvite,
  CreateFamily,
  CreatePairingCode,
  DeleteFamily,
  ExitChildMode,
  GetCurrentSession,
  InviteGuardian,
  ListGuardians,
  ListInvites,
  OpenChildMode,
  OpenRecoverySession,
  PairDevice,
  RequestPasswordReset,
  RevokeDevice,
  SetGuardianPin,
  SignIn,
  SignOut,
  SignOutOnThisDevice,
  UpdatePassword,
} from '../account';
import {
  GetDigestTime,
  SetDigestTime,
  ListNotifications,
  MarkNotificationRead,
  RegisterDevice,
  SubscribeToFamilyEvents,
} from '../alerts';
import { ArchiveChild, ListChildren, RegisterChild, UpdateChild } from '../children';
import {
  ApproveOccurrences,
  GetApprovalHistory,
  GetConfirmationQueue,
  ReturnOccurrence,
} from '../confirmation';
import { GetMyDay, GetWeeklyPanel } from '../dashboard';
import { GetPointsStatement, GetProgress } from '../gamification';
import {
  AnswerHelpRequest,
  ListHelpRequestsByDay,
  ListOpenHelpRequests,
  RequestHelp,
} from '../help';
import {
  CreateSchoolEvent,
  DeleteSchoolEvent,
  ListSchoolEvents,
  UpdateSchoolEvent,
} from '../school-calendar';
import { GetPreferences, SavePreferences } from '../settings';
import {
  ArchiveReward,
  CancelRedemption,
  CreateReward,
  DeliverRedemption,
  ListPendingRedemptions,
  ListRewards,
  RequestRedemption,
  UpdateReward,
} from '../store';
import {
  ArchiveTask,
  SyncTaskOccurrences,
  ChooseOption,
  CompleteStep,
  CreateChoiceGroup,
  CreateTask,
  GetTask,
  ListCategories,
  ListTasks,
  ReorderTasks,
  StartOccurrence,
  SubmitOccurrence,
  UpdateTask,
} from '../tasks';
import type {
  AccountGateway,
  ActiveChildStore,
  AuthGateway,
  FamilyGateway,
  RecoverySessionStore,
} from '../account';
import type {
  FamilyEventsChannel,
  DigestScheduleRepository,
  NotificationsRepository,
  PushRegistrationGateway,
} from '../alerts';
import type { ChildRepository } from '../children';
import type { ConfirmationGateway } from '../confirmation';
import type { MyDayQuery, WeeklyPanelQuery } from '../dashboard';
import type { ProgressQuery } from '../gamification';
import type { HelpGateway } from '../help';
import type { SchoolEventRepository } from '../school-calendar';
import type { PreferencesCache, PreferencesRepository } from '../settings';
import type { Clock, IdempotencyKeyFactory, IdGenerator } from '../shared';
import type { BalanceQuery, RedemptionGateway, RewardRepository } from '../store';
import type {
  CategoryRepository,
  ChoiceGroupRepository,
  EvidenceUploader,
  OccurrenceCommandGateway,
  TaskRepository,
} from '../tasks';

export interface Ports {
  auth: AuthGateway;
  families: FamilyGateway;
  account: AccountGateway;
  activeChild: ActiveChildStore;
  recovery: RecoverySessionStore;
  childRepository: ChildRepository;
  taskRepository: TaskRepository;
  commands: OccurrenceCommandGateway;
  uploader: EvidenceUploader;
  confirmations: ConfirmationGateway;
  myDay: MyDayQuery;
  weeklyPanel: WeeklyPanelQuery;
  progress: ProgressQuery;
  balances: BalanceQuery;
  rewardRepository: RewardRepository;
  redemptionGateway: RedemptionGateway;
  schoolEventRepository: SchoolEventRepository;
  help: HelpGateway;
  familyEvents: FamilyEventsChannel;
  notificationsRepository: NotificationsRepository;
  pushRegistration: PushRegistrationGateway;
  preferencesRepository: PreferencesRepository;
  categoryRepository: CategoryRepository;
  choiceGroupRepository: ChoiceGroupRepository;
  digestSchedule: DigestScheduleRepository;
  preferencesCache: PreferencesCache;
  ids: IdGenerator;
  idempotencyKeys: IdempotencyKeyFactory;
  clock: Clock;
}

export function createUseCases(backend: Ports) {
  const keys = backend.idempotencyKeys;
  const ids = backend.ids;
  const clock = backend.clock;
  const preferences = {
    preferences: backend.preferencesRepository,
    cache: backend.preferencesCache,
  };
  return {
    account: {
      createFamily: new CreateFamily({ auth: backend.auth, families: backend.families }),
      signIn: new SignIn({ auth: backend.auth, recovery: backend.recovery }),
      signOutOnThisDevice: new SignOutOnThisDevice({
        auth: backend.auth,
        recovery: backend.recovery,
        preferences: backend.preferencesCache,
      }),
      signOut: new SignOut({
        auth: backend.auth,
        recovery: backend.recovery,
        preferences: backend.preferencesCache,
      }),
      requestPasswordReset: new RequestPasswordReset(backend.auth),
      setGuardianPin: new SetGuardianPin(backend.account),
      openChildMode: new OpenChildMode({
        children: backend.childRepository,
        activeChild: backend.activeChild,
        families: backend.families,
      }),
      exitChildMode: new ExitChildMode({
        account: backend.account,
        activeChild: backend.activeChild,
        families: backend.families,
      }),
      createPairingCode: new CreatePairingCode(backend.account),
      pairDevice: new PairDevice({ auth: backend.auth, account: backend.account }),
      revokeDevice: new RevokeDevice(backend.account),
      inviteGuardian: new InviteGuardian(backend.account),
      listInvites: new ListInvites(backend.account),
      cancelInvite: new CancelInvite(backend.account),
      acceptInvite: new AcceptInvite(backend.account),
      listGuardians: new ListGuardians(backend.families),
      getCurrentSession: new GetCurrentSession({
        auth: backend.auth,
        families: backend.families,
        recovery: backend.recovery,
        activeChild: backend.activeChild,
      }),
      updatePassword: new UpdatePassword({ auth: backend.auth, recovery: backend.recovery }),
      openRecoverySession: new OpenRecoverySession({
        auth: backend.auth,
        recovery: backend.recovery,
      }),
      deleteFamily: new DeleteFamily({
        account: backend.account,
        auth: backend.auth,
        preferences: backend.preferencesCache,
        families: backend.families,
        activeChild: backend.activeChild,
        recovery: backend.recovery,
      }),
    },
    children: {
      registerChild: new RegisterChild({ children: backend.childRepository, ids }),
      updateChild: new UpdateChild(backend.childRepository),
      archiveChild: new ArchiveChild(backend.childRepository),
      listChildren: new ListChildren(backend.childRepository),
    },
    tasks: {
      createTask: new CreateTask({
        tasks: backend.taskRepository,
        commands: backend.commands,
        ids,
      }),
      updateTask: new UpdateTask({ tasks: backend.taskRepository, commands: backend.commands }),
      archiveTask: new ArchiveTask({ tasks: backend.taskRepository, commands: backend.commands }),
      syncTaskOccurrences: new SyncTaskOccurrences(backend.commands),
      listTasks: new ListTasks(backend.taskRepository),
      getTask: new GetTask(backend.taskRepository),
      startOccurrence: new StartOccurrence({ commands: backend.commands, keys }),
      completeStep: new CompleteStep({ commands: backend.commands, keys }),
      submitOccurrence: new SubmitOccurrence({
        commands: backend.commands,
        uploader: backend.uploader,
        keys,
      }),
      chooseOption: new ChooseOption({ commands: backend.commands, keys }),
      reorderTasks: new ReorderTasks({ commands: backend.commands, keys }),
      listCategories: new ListCategories(backend.categoryRepository),
      createChoiceGroup: new CreateChoiceGroup({
        choiceGroups: backend.choiceGroupRepository,
        families: backend.families,
        ids,
      }),
    },
    confirmation: {
      getConfirmationQueue: new GetConfirmationQueue(backend.confirmations),
      approveOccurrences: new ApproveOccurrences({ confirmations: backend.confirmations, keys }),
      returnOccurrence: new ReturnOccurrence({ confirmations: backend.confirmations, keys }),
      getApprovalHistory: new GetApprovalHistory(backend.confirmations),
    },
    dashboard: {
      getMyDay: new GetMyDay({ myDay: backend.myDay, clock }),
      getWeeklyPanel: new GetWeeklyPanel({ panel: backend.weeklyPanel, clock }),
    },
    gamification: {
      getProgress: new GetProgress(backend.progress),
      getPointsStatement: new GetPointsStatement(backend.progress),
    },
    store: {
      createReward: new CreateReward({ rewards: backend.rewardRepository, ids }),
      updateReward: new UpdateReward(backend.rewardRepository),
      archiveReward: new ArchiveReward(backend.rewardRepository),
      listRewards: new ListRewards({
        rewards: backend.rewardRepository,
        balances: backend.balances,
      }),
      requestRedemption: new RequestRedemption({
        rewards: backend.rewardRepository,
        balances: backend.balances,
        redemptions: backend.redemptionGateway,
        keys,
      }),
      deliverRedemption: new DeliverRedemption({ redemptions: backend.redemptionGateway, keys }),
      cancelRedemption: new CancelRedemption({ redemptions: backend.redemptionGateway, keys }),
      listPendingRedemptions: new ListPendingRedemptions(backend.redemptionGateway),
    },
    schoolCalendar: {
      createSchoolEvent: new CreateSchoolEvent({ events: backend.schoolEventRepository, ids }),
      updateSchoolEvent: new UpdateSchoolEvent(backend.schoolEventRepository),
      deleteSchoolEvent: new DeleteSchoolEvent(backend.schoolEventRepository),
      listSchoolEvents: new ListSchoolEvents(backend.schoolEventRepository),
    },
    help: {
      requestHelp: new RequestHelp({ help: backend.help, keys }),
      answerHelpRequest: new AnswerHelpRequest({ help: backend.help, keys }),
      listOpenHelpRequests: new ListOpenHelpRequests(backend.help),
      listHelpRequestsByDay: new ListHelpRequestsByDay(backend.help),
    },
    alerts: {
      registerDevice: new RegisterDevice(backend.pushRegistration),
      subscribeToFamilyEvents: new SubscribeToFamilyEvents(backend.familyEvents),
      listNotifications: new ListNotifications(backend.notificationsRepository),
      markNotificationRead: new MarkNotificationRead(backend.notificationsRepository),
      getDigestTime: new GetDigestTime(backend.digestSchedule),
      setDigestTime: new SetDigestTime(backend.digestSchedule),
    },
    settings: {
      getPreferences: new GetPreferences(preferences),
      savePreferences: new SavePreferences(preferences),
    },
  };
}

export type UseCases = ReturnType<typeof createUseCases>;
