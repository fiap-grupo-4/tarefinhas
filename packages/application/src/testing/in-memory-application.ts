import {
  AcceptInvite,
  CancelInvite,
  CreateFamily,
  CreatePairingCode,
  DeleteFamily,
  ExitChildMode,
  InviteGuardian,
  ListGuardians,
  ListInvites,
  OpenChildMode,
  PairDevice,
  RequestPasswordReset,
  RevokeDevice,
  SetGuardianPin,
  SignIn,
  SignOut,
} from '../account';
import {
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
import { AnswerHelpRequest, ListOpenHelpRequests, RequestHelp } from '../help';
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
  ChooseOption,
  CompleteStep,
  CreateTask,
  GetTask,
  ListTasks,
  ReorderTasks,
  StartOccurrence,
  SubmitOccurrence,
  UpdateTask,
} from '../tasks';
import type { AccountGateway, ActiveChildStore, AuthGateway, FamilyGateway } from '../account';
import type {
  FamilyEventsChannel,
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
import type { EvidenceUploader, OccurrenceCommandGateway, TaskRepository } from '../tasks';

export interface Ports {
  auth: AuthGateway;
  families: FamilyGateway;
  account: AccountGateway;
  activeChild: ActiveChildStore;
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
      signIn: new SignIn(backend.auth),
      signOut: new SignOut({ auth: backend.auth, activeChild: backend.activeChild }),
      requestPasswordReset: new RequestPasswordReset(backend.auth),
      setGuardianPin: new SetGuardianPin(backend.account),
      openChildMode: new OpenChildMode({
        children: backend.childRepository,
        activeChild: backend.activeChild,
      }),
      exitChildMode: new ExitChildMode({
        account: backend.account,
        activeChild: backend.activeChild,
      }),
      createPairingCode: new CreatePairingCode(backend.account),
      pairDevice: new PairDevice({ auth: backend.auth, account: backend.account }),
      revokeDevice: new RevokeDevice(backend.account),
      inviteGuardian: new InviteGuardian(backend.account),
      listInvites: new ListInvites(backend.account),
      cancelInvite: new CancelInvite(backend.account),
      acceptInvite: new AcceptInvite(backend.account),
      listGuardians: new ListGuardians(backend.families),
      deleteFamily: new DeleteFamily({ account: backend.account, auth: backend.auth }),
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
    },
    alerts: {
      registerDevice: new RegisterDevice(backend.pushRegistration),
      subscribeToFamilyEvents: new SubscribeToFamilyEvents(backend.familyEvents),
      listNotifications: new ListNotifications(backend.notificationsRepository),
      markNotificationRead: new MarkNotificationRead(backend.notificationsRepository),
    },
    settings: {
      getPreferences: new GetPreferences(preferences),
      savePreferences: new SavePreferences(preferences),
    },
  };
}

export type UseCases = ReturnType<typeof createUseCases>;
