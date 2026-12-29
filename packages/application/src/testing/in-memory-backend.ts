import {
  acceptInvite,
  addDays,
  applyTaskChangeToOccurrences,
  approveOccurrence,
  balanceOf,
  cancelInvite,
  cancelRedemption,
  chooseOption,
  completeStep,
  confirmationStrategyFor,
  createInvite,
  deliverRedemption,
  experienceFor,
  fail,
  generationWindow,
  inviteStatus,
  isHiddenByChoice,
  ok,
  openHelpRequest,
  answerHelpRequest,
  planOccurrences,
  pointsEffectOfTransition,
  redeemPairingCode,
  reorderFreeOrderOccurrences,
  requestRedemption,
  returnOccurrence,
  transitionOccurrence,
  type ApprovalRecord,
  type Child,
  type ChoiceGroup,
  type DailyChoice,
  type DomainError,
  type HelpRequest,
  type Invite,
  type LedgerEntry,
  type Occurrence,
  type PairingCode,
  type Points,
  type Preferences,
  type Redemption,
  type Result,
  type Reward,
  type SchoolEvent,
  type Task,
} from '@app/domain';
import type {
  AccountGateway,
  ActiveChildStore,
  RecoverySessionStore,
  AuthGateway,
  AuthUser,
  FamilyGateway,
} from '../account';
import { resolveActiveChild } from '../account';
import type {
  FamilyEvent,
  FamilyEventsChannel,
  NotificationItem,
  NotificationsRepository,
  PushRegistrationGateway,
} from '../alerts';
import type { ChildRepository } from '../children';
import type { ConfirmationGateway } from '../confirmation';
import type { MyDayEntry, MyDayQuery, WeeklyPanelQuery } from '../dashboard';
import type { ProgressQuery } from '../gamification';
import type { HelpGateway } from '../help';
import type { DigestScheduleRepository } from '../alerts';
import type { SchoolEventRepository } from '../school-calendar';
import type { PreferencesCache, PreferencesRepository, ProfileRef } from '../settings';
import {
  appError,
  type AppError,
  type AppResult,
  type Clock,
  type IdempotencyKeyFactory,
  type IdGenerator,
} from '../shared';
import type { BalanceQuery, RedemptionGateway, RewardRepository } from '../store';
import type {
  Category,
  CategoryRepository,
  ChoiceGroupRepository,
  EvidenceUploader,
  OccurrenceCommandGateway,
  TaskRepository,
} from '../tasks';

const defaultCategories: Category[] = (
  [
    ['SELF_CARE', 'Higiene', 'tooth'],
    ['SELF_CARE', 'Vestir-se', 'shirt'],
    ['ORGANIZATION', 'Arrumação', 'box'],
    ['ORGANIZATION', 'Mochila e materiais', 'backpack'],
    ['STUDY', 'Lição de casa', 'book'],
    ['STUDY', 'Leitura', 'book-open'],
    ['HOUSEHOLD', 'Tarefas da casa', 'home'],
    ['HOUSEHOLD', 'Cuidar de pets e plantas', 'sprout'],
    ['WELLBEING', 'Movimento', 'bike'],
    ['WELLBEING', 'Descanso', 'moon'],
  ] as const
).map(([skill, name, icon], index) => ({
  id: `00000000-0000-4000-9000-${String(index + 1).padStart(12, '0')}`,
  skill,
  name,
  icon,
}));

function toApp<T>(result: Result<T, DomainError>): AppResult<T> {
  return result.success ? result : fail<AppError>(result.error);
}

const notFound = (what: string) => fail(appError('NOT_FOUND', `${what} not found`));

function localDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export interface InMemoryBackendOptions {
  clock?: Clock;
  familyId?: string;
  guardianId?: string;
}

export class InMemoryBackend {
  readonly familyId: string;
  readonly guardianId: string;
  readonly clock: Clock;
  readonly users = new Map<string, AuthUser & { password?: string }>();
  /** Without `familyId` the guardian belongs to the sample family. */
  readonly guardians: { id: string; displayName: string; userId: string; familyId?: string }[] = [];
  readonly children = new Map<string, Child>();
  readonly tasks = new Map<string, { task: Task; childIds: string[] }>();
  readonly occurrences = new Map<string, Occurrence>();

  /** As is_hidden_by_choice in the database: an alternative is hidden only once the child has chosen. */
  private isHiddenAlternative(occurrence: Occurrence): boolean {
    const groupId = this.tasks.get(occurrence.taskId)?.task.choiceGroupId;
    if (!groupId) return false;
    const chosen = this.dailyChoices.some(
      (choice) =>
        choice.choiceGroupId === groupId &&
        choice.childId === occurrence.childId &&
        choice.day === occurrence.day,
    );
    const groups = [...this.choiceGroups.values()];
    return chosen && isHiddenByChoice(occurrence, groups, this.dailyChoices);
  }
  /** When each occurrence was last submitted, as the queue reports it. */
  readonly submittedAtOf = new Map<string, string>();
  readonly choiceGroups = new Map<string, ChoiceGroup>();
  readonly dailyChoices: DailyChoice[] = [];
  readonly approvals: ApprovalRecord[] = [];
  readonly ledger: LedgerEntry[] = [];
  readonly experience = new Map<string, number>();
  readonly helpByOccurrence = new Set<string>();
  readonly rewards = new Map<string, Reward>();
  readonly redemptions = new Map<string, Redemption & { requestedAt: string }>();
  readonly schoolEvents = new Map<string, SchoolEvent>();
  readonly helpRequests = new Map<string, HelpRequest>();
  readonly preferences = new Map<string, Preferences>();
  readonly categories = new Map<string, Category>(
    defaultCategories.map((category) => [category.id, category]),
  );
  readonly digestTimes = new Map<string, string | null>();
  readonly cachedPreferences = new Map<string, Preferences>();
  readonly notifications: NotificationItem[] = [];
  readonly pushTokens: string[] = [];
  readonly pairingCodes = new Map<string, PairingCode>();
  readonly invites = new Map<string, Invite & { token: string; createdAt: Date }>();
  readonly uploads = new Set<string>();
  readonly devices = new Map<string, string>();
  readonly listeners = new Set<(event: FamilyEvent) => void>();
  currentUserId: string | undefined;
  /** Where the last recovery email would have landed, for tests and mocks. */
  lastRecoveryUrl: string | undefined;
  private readonly recoveryTokens = new Map<string, string>();
  private readonly markedChildren = new Map<string, string>();

  private familyOfUser(userId = this.currentUserId) {
    const guardian = this.guardians.find((entry) => entry.userId === userId);
    return guardian && (guardian.familyId ?? this.familyId);
  }

  /** The child the current session acts as: that of a paired device, or of child mode. */
  get activeChildId(): string | undefined {
    const paired = this.devices.get(this.currentUserId ?? '');
    return paired ?? this.markedChildren.get(this.familyOfUser() ?? this.familyId);
  }

  /** Shortcut for tests: marks child mode for the family of the current session. */
  set activeChildId(childId: string | undefined) {
    const familyId = this.familyOfUser() ?? this.familyId;
    if (childId) this.markedChildren.set(familyId, childId);
    else this.markedChildren.delete(familyId);
  }

  private pinOf(familyId: string) {
    return familyId === this.familyId ? this.guardianPin : this.otherPins.get(familyId);
  }

  // What the API client sends as X-Active-Child-Id, and how the API judges it.
  private async childHeaderRefused() {
    const header = await resolveActiveChild({
      activeChild: this.activeChild,
      familyOfSession: async () => ok(this.familyOfUser()),
    });
    if (!header.success) return header;
    const child = header.data ? this.children.get(header.data) : undefined;
    if (header.data && (!child || child.familyId !== this.familyOfUser())) {
      return fail(appError('FORBIDDEN', 'The active child does not belong to this family'));
    }
    return ok(undefined);
  }
  /** PIN of the sample family; families created later keep theirs in `otherPins`. */
  guardianPin: string | undefined;
  private readonly otherPins = new Map<string, string>();
  private sequence = 0;

  constructor(options: InMemoryBackendOptions = {}) {
    this.clock = options.clock ?? { now: () => new Date() };
    this.familyId = options.familyId ?? this.uuid();
    this.guardianId = options.guardianId ?? this.uuid();
  }

  uuid(): string {
    this.sequence += 1;
    return `00000000-0000-4000-8000-${String(this.sequence).padStart(12, '0')}`;
  }

  today(): string {
    return localDay(this.clock.now());
  }

  emit(event: FamilyEvent) {
    for (const listener of this.listeners) listener(event);
  }

  balance(childId: string): number {
    return balanceOf(this.ledger.filter((entry) => entry.childId === childId));
  }

  private credit(occurrence: Occurrence, from: Occurrence['status']) {
    const entry = pointsEffectOfTransition({
      childId: occurrence.childId,
      occurrenceId: occurrence.id,
      from,
      to: 'APPROVED',
      pointsSnapshot: occurrence.pointsSnapshot,
    });
    if (
      !entry ||
      this.ledger.some(
        (item) => item.reason === entry.reason && item.referenceId === entry.referenceId,
      )
    ) {
      return { pointsCredited: 0, experienceGained: 0 };
    }
    this.ledger.push(entry);
    const task = this.tasks.get(occurrence.taskId)?.task;
    const gained = experienceFor({
      confirmationLevel: task?.confirmationLevel ?? 'GUARDIAN',
      helpRequested: this.helpByOccurrence.has(occurrence.id),
    });
    const key = `${occurrence.childId}:${task?.categoryId ?? 'default'}`;
    this.experience.set(key, (this.experience.get(key) ?? 0) + gained);
    this.emit({ topic: 'points_ledger', type: 'INSERT', recordId: occurrence.id });
    return { pointsCredited: entry.amount, experienceGained: gained };
  }

  readonly ids: IdGenerator = { next: () => this.uuid() };
  readonly idempotencyKeys: IdempotencyKeyFactory = { create: () => `key-${this.uuid()}` };

  private recoveryUserId: string | undefined;

  readonly recovery: RecoverySessionStore = {
    get: async () => this.recoveryUserId,
    set: async (userId) => {
      this.recoveryUserId = userId;
    },
  };

  readonly activeChild: ActiveChildStore = {
    all: async () => Object.fromEntries(this.markedChildren),
    set: async (familyId, childId) => {
      if (childId) this.markedChildren.set(familyId, childId);
      else this.markedChildren.delete(familyId);
    },
  };

  readonly auth: AuthGateway = {
    signUp: async ({ email, password }) => {
      if ([...this.users.values()].some((user) => user.email === email)) {
        return fail(appError('EMAIL_ALREADY_REGISTERED', 'Email already registered'));
      }
      const user = { id: this.uuid(), email, password, isAnonymous: false };
      this.users.set(user.id, user);
      this.currentUserId = user.id;
      return ok({ id: user.id, email, isAnonymous: false });
    },
    signIn: async ({ email, password }) => {
      const user = [...this.users.values()].find(
        (entry) => entry.email === email && entry.password === password,
      );
      if (!user) return fail(appError('INVALID_CREDENTIALS', 'Email or password is invalid'));
      this.currentUserId = user.id;
      return ok({ id: user.id, email: user.email, isAnonymous: false });
    },
    signInAnonymously: async () => {
      const user = { id: this.uuid(), isAnonymous: true };
      this.users.set(user.id, user);
      this.currentUserId = user.id;
      return ok(user);
    },
    signOut: async () => {
      this.currentUserId = undefined;
      return ok(undefined);
    },
    requestPasswordReset: async (email, redirectTo) => {
      const user = [...this.users.values()].find((entry) => entry.email === email);
      // Unknown addresses succeed too, so that accounts cannot be probed.
      if (user) {
        const token = this.uuid();
        this.recoveryTokens.set(token, user.id);
        this.lastRecoveryUrl = `${redirectTo ?? 'http://localhost:3000'}?code=${token}`;
      }
      return ok(undefined);
    },
    sessionFromRecoveryUrl: async (url) => {
      if (url.includes('error_code=otp_expired')) {
        return fail(appError('RECOVERY_LINK_EXPIRED', 'The recovery link has expired'));
      }
      const code = /[?&]code=([^&#]+)/.exec(url)?.[1];
      if (!code) {
        return fail(appError('RECOVERY_LINK_INVALID', 'This is not a valid recovery link'));
      }
      // As on a real device: only a code asked for here, and not used yet, can be exchanged.
      const user = this.users.get(this.recoveryTokens.get(code) ?? '');
      if (!user) {
        return fail(
          appError('RECOVERY_LINK_OTHER_DEVICE', 'The link was not requested on this device'),
        );
      }
      this.recoveryTokens.delete(code);
      this.currentUserId = user.id;
      return ok({ id: user.id, email: user.email, isAnonymous: false });
    },
    updatePassword: async (password) => {
      const user = this.currentUserId ? this.users.get(this.currentUserId) : undefined;
      if (!user) return fail(appError('UNAUTHORIZED', 'Authentication is required'));
      this.users.set(user.id, { ...user, password });
      return ok(undefined);
    },
    currentUser: async () => {
      const user = this.currentUserId ? this.users.get(this.currentUserId) : undefined;
      return ok(
        user ? { id: user.id, email: user.email, isAnonymous: user.isAnonymous } : undefined,
      );
    },
  };

  readonly families: FamilyGateway = {
    currentPairedChild: async () => {
      const childId = this.devices.get(this.currentUserId ?? '');
      return ok(childId ? { childId } : undefined);
    },
    currentGuardian: async () => {
      const guardian = this.guardians.find((entry) => entry.userId === this.currentUserId);
      if (!guardian) return ok(undefined);
      const familyId = guardian.familyId ?? this.familyId;
      return ok({
        guardianId: guardian.id,
        displayName: guardian.displayName,
        familyId,
        hasPin: this.pinOf(familyId) !== undefined,
      });
    },
    createFamily: async ({ displayName }) => {
      if (!this.currentUserId) return fail(appError('UNAUTHORIZED', 'Authentication is required'));
      if (this.familyOfUser()) {
        return fail(appError('FAMILY_ALREADY_EXISTS', 'This account already belongs to a family'));
      }
      const taken = this.guardians.length > 0;
      const familyId = taken ? this.uuid() : this.familyId;
      const id = taken ? this.uuid() : this.guardianId;
      this.guardians.push({ id, displayName, userId: this.currentUserId, familyId });
      return ok({ familyId });
    },
    listGuardians: async () =>
      ok(
        this.guardians.map((guardian) => ({
          id: guardian.id,
          displayName: guardian.displayName,
          isCurrentUser: guardian.userId === this.currentUserId,
        })),
      ),
  };

  readonly account: AccountGateway = {
    setGuardianPin: async (pin) => {
      const familyId = this.familyOfUser() ?? this.familyId;
      if (familyId === this.familyId) this.guardianPin = pin;
      else this.otherPins.set(familyId, pin);
      return ok(undefined);
    },
    verifyGuardianPin: async (pin) =>
      pin === this.pinOf(this.familyOfUser() ?? this.familyId)
        ? ok(undefined)
        : fail(appError('INVALID_PIN', 'The PIN does not match')),
    createPairingCode: async (childId) => {
      if (!this.children.has(childId)) return notFound('Child');
      const code = String(100000 + (this.sequence % 900000)).padStart(6, '0');
      const expiresAt = new Date(this.clock.now().getTime() + 10 * 60_000);
      this.pairingCodes.set(code, { id: this.uuid(), childId, familyId: this.familyId, expiresAt });
      return ok({ code, expiresAt: expiresAt.toISOString() });
    },
    redeemPairingCode: async (code) => {
      const allowed = await this.childHeaderRefused();
      if (!allowed.success) return allowed;
      const redeemed = toApp(redeemPairingCode(this.pairingCodes.get(code), this.clock.now()));
      if (!redeemed.success) return redeemed;
      this.pairingCodes.set(code, redeemed.data);
      const child = this.children.get(redeemed.data.childId) as Child;
      if (this.currentUserId) this.devices.set(this.currentUserId, child.id);
      return ok({
        childId: child.id,
        familyId: this.familyId,
        nickname: child.nickname,
        avatar: child.avatar,
      });
    },
    revokeDevice: async (deviceId) =>
      this.devices.delete(deviceId) ? ok(undefined) : notFound('Device'),
    createInvite: async (email) => {
      const invite = createInvite({
        id: this.uuid(),
        familyId: this.familyId,
        createdBy: this.guardianId,
        email,
        now: this.clock.now(),
      });
      const token = `token-${invite.id}`;
      this.invites.set(invite.id, { ...invite, token, createdAt: this.clock.now() });
      return ok({
        id: invite.id,
        url: `http://localhost:3000/convite/${token}`,
        expiresAt: invite.expiresAt.toISOString(),
      });
    },
    listInvites: async () =>
      ok(
        [...this.invites.values()].map((invite) => ({
          id: invite.id,
          email: invite.email,
          status: inviteStatus(invite, this.clock.now()),
          expiresAt: invite.expiresAt.toISOString(),
          createdAt: invite.createdAt.toISOString(),
        })),
      ),
    cancelInvite: async (inviteId) => {
      const invite = this.invites.get(inviteId);
      if (!invite) return notFound('Invite');
      const cancelled = toApp(cancelInvite(invite, this.clock.now()));
      if (!cancelled.success) return cancelled;
      this.invites.set(inviteId, { ...invite, ...cancelled.data });
      return ok(undefined);
    },
    acceptInvite: async (token, displayName) => {
      const invite = [...this.invites.values()].find((entry) => entry.token === token);
      if (!invite) return notFound('Invite');
      const accepted = toApp(acceptInvite(invite, this.currentUserId ?? 'guest', this.clock.now()));
      if (!accepted.success) return accepted;
      this.invites.set(invite.id, { ...invite, ...accepted.data });
      this.guardians.push({ id: this.uuid(), displayName, userId: this.currentUserId ?? 'guest' });
      return ok({ familyId: this.familyId });
    },
    deleteFamily: async (pin) => {
      if (pin !== this.guardianPin) return fail(appError('INVALID_PIN', 'The PIN does not match'));
      this.children.clear();
      this.tasks.clear();
      this.occurrences.clear();
      this.ledger.length = 0;
      this.guardians.length = 0;
      return ok(undefined);
    },
  };

  readonly childRepository: ChildRepository = {
    list: async (options) =>
      ok(
        [...this.children.values()].filter((child) => options?.includeArchived || !child.archived),
      ),
    get: async (id) => ok(this.children.get(id)),
    save: async (child) => {
      this.children.set(child.id, child);
      return ok(undefined);
    },
  };

  private readonly taskVersions = new Map<string, number>();

  /** Entries put straight into `tasks` are at version 0. */
  taskVersion(taskId: string) {
    return String(this.taskVersions.get(taskId) ?? 0);
  }

  private bumpTaskVersion(taskId: string) {
    this.taskVersions.set(taskId, (this.taskVersions.get(taskId) ?? 0) + 1);
    return this.taskVersion(taskId);
  }

  private withVersion(entry: { task: Task; childIds: string[] }) {
    return { ...entry, updatedAt: this.taskVersion(entry.task.id) };
  }

  readonly taskRepository: TaskRepository = {
    list: async (options) =>
      ok(
        [...this.tasks.values()]
          .filter((entry) => options?.includeArchived || !entry.task.archived)
          .map((entry) => this.withVersion(entry)),
      ),
    get: async (id) => {
      const entry = this.tasks.get(id);
      return ok(entry && this.withVersion(entry));
    },
    save: async (task, childIds, expectedUpdatedAt) => {
      if (childIds.some((childId) => this.children.get(childId)?.familyId !== task.familyId)) {
        return fail(appError('FORBIDDEN', 'Every child must belong to the family'));
      }
      const current = this.tasks.has(task.id) ? this.taskVersion(task.id) : undefined;
      if (current !== expectedUpdatedAt) {
        return fail(appError('CONFLICT', 'The task changed since it was read'));
      }
      this.tasks.set(task.id, { task, childIds: [...childIds] });
      return ok(this.bumpTaskVersion(task.id));
    },
  };

  private ownOccurrence(id: string): Occurrence | undefined {
    const occurrence = this.occurrences.get(id);
    if (!occurrence) return undefined;
    return !this.activeChildId || occurrence.childId === this.activeChildId
      ? occurrence
      : undefined;
  }

  readonly commands: OccurrenceCommandGateway = {
    start: async (occurrenceId) => {
      const occurrence = this.ownOccurrence(occurrenceId);
      if (!occurrence) return notFound('Occurrence');
      const level = this.tasks.get(occurrence.taskId)?.task.confirmationLevel ?? 'GUARDIAN';
      const next = toApp(transitionOccurrence(occurrence.status, level, 'START'));
      if (!next.success) return next;
      this.occurrences.set(occurrenceId, { ...occurrence, status: next.data });
      this.emit({ topic: 'occurrence', type: 'UPDATE', recordId: occurrenceId });
      return ok({ id: occurrenceId, status: next.data, currentStep: occurrence.currentStep });
    },
    completeStep: async (occurrenceId, position) => {
      const occurrence = this.ownOccurrence(occurrenceId);
      if (!occurrence) return notFound('Occurrence');
      const steps = this.tasks.get(occurrence.taskId)?.task.steps?.length ?? 0;
      const step = toApp(completeStep(occurrence, steps, position));
      if (!step.success) return step;
      this.occurrences.set(occurrenceId, { ...occurrence, currentStep: step.data });
      return ok({ id: occurrenceId, status: occurrence.status, currentStep: step.data });
    },
    submit: async (occurrenceId, evidencePath) => {
      const occurrence = this.ownOccurrence(occurrenceId);
      if (!occurrence) return notFound('Occurrence');
      const task = this.tasks.get(occurrence.taskId)?.task;
      const steps = task?.steps?.length ?? 0;
      if (occurrence.currentStep < steps) {
        return fail(appError('STEPS_INCOMPLETE', 'All steps must be completed before submitting'));
      }
      const path = evidencePath ?? occurrence.evidencePath;
      const outcome = toApp(
        confirmationStrategyFor(task?.confirmationLevel ?? 'GUARDIAN').submit({
          status: occurrence.status,
          evidencePath: path,
        }),
      );
      if (!outcome.success) return outcome;
      const updated = {
        ...occurrence,
        status: outcome.data.status,
        ...(path ? { evidencePath: path } : {}),
      };
      this.occurrences.set(occurrenceId, updated);
      this.submittedAtOf.set(occurrenceId, new Date().toISOString());
      const credit = outcome.data.creditsNow
        ? this.credit(updated, occurrence.status)
        : { pointsCredited: 0, experienceGained: 0 };
      this.emit({ topic: 'occurrence', type: 'UPDATE', recordId: occurrenceId });
      return ok({
        id: occurrenceId,
        status: outcome.data.status,
        currentStep: occurrence.currentStep,
        ...credit,
        balance: this.balance(occurrence.childId),
      });
    },
    reorder: async ({ day, period, orderedIds }) => {
      const childId = this.activeChildId;
      const candidates = [...this.occurrences.values()]
        .filter(
          (occurrence) => occurrence.day === day && (!childId || occurrence.childId === childId),
        )
        .map((occurrence) => {
          const task = this.tasks.get(occurrence.taskId)?.task;
          return {
            ...occurrence,
            period: task?.period ?? 'MORNING',
            freeOrder: task?.freeOrder ?? false,
          };
        });
      const reordered = toApp(reorderFreeOrderOccurrences(candidates, period, orderedIds));
      if (!reordered.success) return reordered;
      for (const item of reordered.data) {
        const current = this.occurrences.get(item.id) as Occurrence;
        this.occurrences.set(item.id, { ...current, position: item.position });
      }
      return ok(reordered.data.map(({ id, position }) => ({ id, position })));
    },
    choose: async (choiceGroupId, { day, taskId }) => {
      const group = this.choiceGroups.get(choiceGroupId);
      const childId = this.activeChildId;
      if (!group || !childId) return notFound('Choice group');
      const chosen = [...this.occurrences.values()].find(
        (occurrence) =>
          occurrence.taskId === taskId && occurrence.childId === childId && occurrence.day === day,
      );
      if (!chosen)
        return fail(appError('INVALID_CHOICE', 'This option is not planned for the day'));
      const current = this.dailyChoices.find(
        (choice) =>
          choice.choiceGroupId === choiceGroupId &&
          choice.childId === childId &&
          choice.day === day,
      );
      const currentOccurrence = current
        ? [...this.occurrences.values()].find(
            (occurrence) =>
              occurrence.taskId === current.chosenTaskId &&
              occurrence.childId === childId &&
              occurrence.day === day,
          )
        : undefined;
      const choice = toApp(
        chooseOption({ group, childId, day, taskId, current, currentOccurrence }),
      );
      if (!choice.success) return choice;
      if (current) Object.assign(current, choice.data);
      else this.dailyChoices.push(choice.data);
      return ok({ chosenTaskId: taskId, occurrenceId: chosen.id });
    },
    syncTaskOccurrences: async (taskId) => {
      const entry = this.tasks.get(taskId);
      if (!entry) return notFound('Task');
      const today = this.today();
      const existing = [...this.occurrences.values()].filter(
        (occurrence) => occurrence.taskId === taskId && occurrence.day >= today,
      );
      const changes = applyTaskChangeToOccurrences(entry.task, existing, today, entry.childIds);
      for (const occurrence of changes.update) this.occurrences.set(occurrence.id, occurrence);
      for (const id of changes.remove) this.occurrences.delete(id);
      const window = generationWindow(today);
      const planned = planOccurrences({
        tasks: [entry.task],
        assignments: entry.childIds.map((childId) => ({ taskId, childId })),
        archivedChildIds: new Set(
          [...this.children.values()].filter((c) => c.archived).map((c) => c.id),
        ),
        existing: [...this.occurrences.values()],
        from: window.from,
        to: window.to,
      });
      for (const occurrence of planned) {
        const id = this.uuid();
        this.occurrences.set(id, { ...occurrence, id });
      }
      return ok({
        created: planned.length,
        updated: changes.update.length,
        removed: changes.remove.length,
      });
    },
    createEvidenceUploadUrl: async (occurrenceId, extension) => {
      const occurrence = this.ownOccurrence(occurrenceId);
      if (!occurrence) return notFound('Occurrence');
      const path = `${this.familyId}/${occurrence.childId}/${occurrenceId}/${this.uuid()}.${extension}`;
      return ok({ path, signedUrl: `memory://${path}`, token: 'token' });
    },
  };

  readonly uploader: EvidenceUploader = {
    upload: async (target) => {
      this.uploads.add(target.path);
      return ok(undefined);
    },
  };

  readonly confirmations: ConfirmationGateway = {
    queue: async (options) =>
      ok(
        [...this.occurrences.values()]
          .filter(
            (occurrence) =>
              occurrence.status === 'SUBMITTED' &&
              (!options?.childId || occurrence.childId === options.childId),
          )
          .map((occurrence) => {
            const child = this.children.get(occurrence.childId);
            const task = this.tasks.get(occurrence.taskId)?.task;
            return {
              occurrenceId: occurrence.id,
              childId: occurrence.childId,
              childNickname: child?.nickname ?? '',
              childAvatar: child?.avatar ?? '',
              title: occurrence.titleSnapshot,
              icon: task?.icon ?? 'check',
              confirmationLevel: task?.confirmationLevel ?? 'GUARDIAN',
              points: occurrence.pointsSnapshot,
              evidenceUrl: occurrence.evidencePath
                ? `memory://${occurrence.evidencePath}`
                : undefined,
              day: occurrence.day,
              submittedAt: this.submittedAtOf.get(occurrence.id),
            };
          }),
      ),
    decide: async ({ occurrenceId, decision, message }) => {
      const occurrence = this.occurrences.get(occurrenceId);
      if (!occurrence) return notFound('Occurrence');
      const record = toApp(
        decision === 'APPROVE'
          ? approveOccurrence(occurrence, this.guardianId, this.clock.now())
          : returnOccurrence(occurrence, this.guardianId, message, this.clock.now()),
      );
      if (!record.success) return record;
      const status = decision === 'APPROVE' ? 'APPROVED' : 'RETURNED';
      const updated = { ...occurrence, status } as Occurrence;
      this.occurrences.set(occurrenceId, updated);
      this.approvals.push(record.data);
      const credit =
        status === 'APPROVED'
          ? this.credit(updated, occurrence.status)
          : { pointsCredited: 0, experienceGained: 0 };
      this.emit({ topic: 'occurrence', type: 'UPDATE', recordId: occurrenceId });
      return ok({ occurrenceId, status, ...credit, balance: this.balance(occurrence.childId) });
    },
    approveBatch: async (occurrenceIds) => {
      const results = [];
      for (const occurrenceId of occurrenceIds) {
        const result = await this.confirmations.decide(
          { occurrenceId, decision: 'APPROVE' },
          'batch',
        );
        results.push(
          result.success
            ? { occurrenceId, outcome: 'APPROVED' as const }
            : {
                occurrenceId,
                outcome:
                  result.error.code === 'OCCURRENCE_ALREADY_APPROVED'
                    ? ('ALREADY_HANDLED' as const)
                    : ('FAILED' as const),
                errorCode: result.error.code,
              },
        );
      }
      return ok(results);
    },
    history: async ({ childId, limit }) =>
      ok(
        this.approvals
          .map((record) => {
            const occurrence = this.occurrences.get(record.occurrenceId);
            return {
              occurrenceId: record.occurrenceId,
              childId: occurrence?.childId ?? '',
              childNickname: this.children.get(occurrence?.childId ?? '')?.nickname ?? '',
              title: occurrence?.titleSnapshot ?? '',
              guardianName:
                this.guardians.find((guardian) => guardian.id === record.guardianId)?.displayName ??
                null,
              decision: record.decision,
              message: record.message ?? null,
              createdAt: record.createdAt.toISOString(),
            };
          })
          .filter((item) => !childId || item.childId === childId)
          .slice(-limit)
          .reverse(),
      ),
  };

  readonly myDay: MyDayQuery = {
    items: async (childId, day) => {
      const occurrences = [...this.occurrences.values()]
        .filter((occurrence) => occurrence.childId === childId && occurrence.day === day)
        .filter((occurrence) => !this.isHiddenAlternative(occurrence));
      const entries: MyDayEntry[] = occurrences.map((occurrence) => {
        const task = this.tasks.get(occurrence.taskId)?.task;
        return {
          kind: 'OCCURRENCE',
          id: occurrence.id,
          period: task?.period ?? 'MORNING',
          scheduledTime: task?.scheduledTime,
          position: occurrence.position,
          status: occurrence.status,
          title: occurrence.titleSnapshot,
          icon: task?.icon ?? 'check',
          currentStep: occurrence.currentStep,
          stepCount: task?.steps?.length ?? 0,
          timerMinutes: task?.timerMinutes,
          confirmationLevel: task?.confirmationLevel,
          freeOrder: task?.freeOrder,
          choiceGroupId: task?.choiceGroupId,
          points: occurrence.pointsSnapshot,
          taskId: occurrence.taskId,
          supportLevel: task?.supportLevel ?? 'FULL',
        };
      });
      const events: MyDayEntry[] = [...this.schoolEvents.values()]
        .filter((event) => event.childId === childId && event.day === day)
        .map((event) => ({
          kind: 'SCHOOL_EVENT',
          id: event.id,
          period:
            event.startTime && event.startTime >= '12:00'
              ? event.startTime >= '18:00'
                ? 'NIGHT'
                : 'AFTERNOON'
              : 'MORNING',
          scheduledTime: event.startTime,
          title: event.title,
          icon: 'school',
          schoolEventType: event.type,
        }));
      return ok([...entries, ...events]);
    },
  };

  readonly weeklyPanel: WeeklyPanelQuery = {
    occurrences: async (childId, from, to) =>
      ok(
        [...this.occurrences.values()]
          .filter(
            (occurrence) =>
              occurrence.childId === childId &&
              occurrence.day >= from &&
              occurrence.day <= to &&
              !this.isHiddenAlternative(occurrence),
          )
          .map(({ day, status }) => ({ day, status })),
      ),
  };

  readonly progress: ProgressQuery = {
    progress: async (childId) =>
      ok({
        balance: this.balance(childId),
        skills: [...this.experience.entries()]
          .filter(([key]) => key.startsWith(`${childId}:`))
          .map(([key, experience]) => ({
            skillCode: key.split(':')[1] ?? '',
            skillName: key.split(':')[1] ?? '',
            experience,
          })),
        achievements: this.ledger.some(
          (entry) => entry.childId === childId && entry.reason === 'CREDIT_APPROVAL',
        )
          ? ['FIRST_TASK']
          : [],
        recentDays: [],
      }),
    statement: async (childId, limit) =>
      ok(
        this.ledger
          .filter((entry) => entry.childId === childId)
          .slice(-limit)
          .reverse()
          .map((entry) => ({
            amount: entry.amount,
            reason: entry.reason,
            createdAt: this.clock.now().toISOString(),
          })),
      ),
  };

  readonly balances: BalanceQuery = { balance: async (childId) => ok(this.balance(childId)) };

  readonly rewardRepository: RewardRepository = {
    list: async (options) =>
      ok(
        [...this.rewards.values()].filter((reward) => options?.includeArchived || !reward.archived),
      ),
    get: async (id) => ok(this.rewards.get(id)),
    save: async (reward) => {
      this.rewards.set(reward.id, reward);
      return ok(undefined);
    },
  };

  readonly redemptionGateway: RedemptionGateway = {
    request: async (rewardId) => {
      const reward = this.rewards.get(rewardId);
      const childId = this.activeChildId;
      if (!reward || !childId) return notFound('Experience');
      const requested = toApp(
        requestRedemption({ id: this.uuid(), reward, childId, balance: this.balance(childId) }),
      );
      if (!requested.success) return requested;
      this.redemptions.set(requested.data.redemption.id, {
        ...requested.data.redemption,
        requestedAt: this.clock.now().toISOString(),
      });
      this.ledger.push(requested.data.debit);
      return ok({
        redemptionId: requested.data.redemption.id,
        status: 'REQUESTED',
        balance: this.balance(childId),
      });
    },
    deliver: async (redemptionId) => {
      const redemption = this.redemptions.get(redemptionId);
      if (!redemption) return notFound('Redemption');
      const delivered = toApp(deliverRedemption(redemption));
      if (!delivered.success) return delivered;
      this.redemptions.set(redemptionId, { ...redemption, status: 'DELIVERED' });
      return ok({ redemptionId, status: 'DELIVERED', balance: this.balance(redemption.childId) });
    },
    cancel: async (redemptionId) => {
      const redemption = this.redemptions.get(redemptionId);
      if (!redemption) return notFound('Redemption');
      const cancelled = toApp(cancelRedemption(redemption));
      if (!cancelled.success) return cancelled;
      this.redemptions.set(redemptionId, { ...redemption, status: 'CANCELLED' });
      this.ledger.push(cancelled.data.refund);
      return ok({ redemptionId, status: 'CANCELLED', balance: this.balance(redemption.childId) });
    },
    list: async ({ status }) =>
      ok(
        [...this.redemptions.values()]
          .filter((redemption) => !status || redemption.status === status)
          .map((redemption) => ({
            id: redemption.id,
            rewardId: redemption.rewardId,
            childId: redemption.childId,
            childNickname: this.children.get(redemption.childId)?.nickname ?? '',
            title: redemption.titleSnapshot,
            cost: redemption.costSnapshot,
            status: redemption.status,
            requestedAt: redemption.requestedAt,
          })),
      ),
  };

  readonly schoolEventRepository: SchoolEventRepository = {
    list: async ({ childId, from, to }) =>
      ok(
        [...this.schoolEvents.values()]
          .filter(
            (event) =>
              (!childId || event.childId === childId) && event.day >= from && event.day <= to,
          )
          .sort((a, b) => a.day.localeCompare(b.day)),
      ),
    get: async (id) => ok(this.schoolEvents.get(id)),
    save: async (event) => {
      this.schoolEvents.set(event.id, event);
      return ok(undefined);
    },
    delete: async (id) => {
      return this.schoolEvents.delete(id) ? ok(undefined) : notFound('School event');
    },
  };

  readonly help: HelpGateway = {
    request: async (occurrenceId) => {
      const occurrence = this.ownOccurrence(occurrenceId);
      if (!occurrence) return notFound('Occurrence');
      const hasActiveRequest = [...this.helpRequests.values()].some(
        (request) => request.occurrenceId === occurrenceId && request.status !== 'RESOLVED',
      );
      const opened = toApp(
        openHelpRequest({
          id: this.uuid(),
          occurrenceId,
          childId: occurrence.childId,
          familyId: this.familyId,
          occurrenceStatus: occurrence.status,
          hasActiveRequest,
          now: this.clock.now(),
        }),
      );
      if (!opened.success) return opened;
      this.helpRequests.set(opened.data.id, opened.data);
      this.helpByOccurrence.add(occurrenceId);
      this.notifications.push({
        id: this.uuid(),
        kind: 'HELP_REQUESTED',
        payload: { occurrenceId },
        createdAt: this.clock.now().toISOString(),
      });
      this.emit({ topic: 'help_request', type: 'INSERT', recordId: opened.data.id });
      return ok({ helpRequestId: opened.data.id, status: opened.data.status });
    },
    answer: async (helpRequestId, answer) => {
      const request = this.helpRequests.get(helpRequestId);
      if (!request) return notFound('Help request');
      const answered = toApp(answerHelpRequest(request, answer, this.guardianId));
      if (!answered.success) return answered;
      this.helpRequests.set(helpRequestId, answered.data);
      this.emit({ topic: 'help_request', type: 'UPDATE', recordId: helpRequestId });
      return ok({ helpRequestId, status: answered.data.status });
    },
    listActive: async () =>
      ok(
        [...this.helpRequests.values()]
          .filter((request) => request.status !== 'RESOLVED')
          .map((request) => ({
            id: request.id,
            occurrenceId: request.occurrenceId,
            childId: request.childId,
            childNickname: this.children.get(request.childId)?.nickname ?? '',
            taskTitle: this.occurrences.get(request.occurrenceId)?.titleSnapshot ?? '',
            status: request.status,
            createdAt: request.createdAt.toISOString(),
          })),
      ),
    listByDay: async ({ childId, from, to }) =>
      ok(
        [...this.helpRequests.values()]
          .flatMap((request) => {
            const occurrence = this.occurrences.get(request.occurrenceId);
            if (request.childId !== childId || !occurrence) return [];
            if (occurrence.day < from || occurrence.day > to) return [];
            return [
              {
                id: request.id,
                occurrenceId: request.occurrenceId,
                childId,
                childNickname: this.children.get(childId)?.nickname ?? '',
                taskTitle: occurrence.titleSnapshot,
                status: request.status,
                createdAt: request.createdAt.toISOString(),
                day: occurrence.day,
              },
            ];
          })
          .sort((a, b) => a.day.localeCompare(b.day) || a.createdAt.localeCompare(b.createdAt)),
      ),
  };

  readonly familyEvents: FamilyEventsChannel = {
    subscribe: (_familyId, listener) => {
      this.listeners.add(listener);
      return () => this.listeners.delete(listener);
    },
  };

  readonly notificationsRepository: NotificationsRepository = {
    list: async (limit) => ok(this.notifications.slice(-limit).reverse()),
    markRead: async (id) => {
      const notification = this.notifications.find((item) => item.id === id);
      if (!notification) return notFound('Notification');
      notification.readAt = this.clock.now().toISOString();
      return ok(undefined);
    },
  };

  readonly pushRegistration: PushRegistrationGateway = {
    register: async (token) => {
      if (!this.pushTokens.includes(token)) this.pushTokens.push(token);
      return ok(undefined);
    },
  };

  readonly categoryRepository: CategoryRepository = {
    list: async () =>
      ok([...this.categories.values()].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))),
  };

  readonly choiceGroupRepository: ChoiceGroupRepository = {
    create: async (group) => {
      const entries = group.taskIds.map((taskId) => this.tasks.get(taskId));
      const available = entries.every(
        (entry) =>
          entry &&
          entry.task.familyId === group.familyId &&
          !entry.task.archived &&
          !entry.task.choiceGroupId,
      );
      if (!available) {
        return fail(appError('INVALID_CHOICE_GROUP', 'Every task must be active and ungrouped'));
      }
      this.choiceGroups.set(group.id, group);
      for (const entry of entries as { task: Task; childIds: string[] }[]) {
        this.bumpTaskVersion(entry.task.id);
        this.tasks.set(entry.task.id, {
          ...entry,
          task: { ...entry.task, choiceGroupId: group.id },
        });
      }
      return ok(undefined);
    },
  };

  readonly digestSchedule: DigestScheduleRepository = {
    get: async () => ok({ digestTime: this.digestTimes.get(this.guardianId) ?? null }),
    save: async (digestTime) => {
      this.digestTimes.set(this.guardianId, digestTime);
      return ok(undefined);
    },
  };

  readonly preferencesRepository: PreferencesRepository = {
    get: async (profile: ProfileRef) =>
      ok(this.preferences.get(`${profile.profileType}:${profile.profileId}`)),
    save: async (profile, preferences) => {
      this.preferences.set(`${profile.profileType}:${profile.profileId}`, preferences);
      return ok(undefined);
    },
  };

  readonly preferencesCache: PreferencesCache = {
    read: async (profile) =>
      this.cachedPreferences.get(`${profile.profileType}:${profile.profileId}`),
    write: async (profile, preferences) => {
      this.cachedPreferences.set(`${profile.profileType}:${profile.profileId}`, preferences);
    },
    clear: async () => {
      this.cachedPreferences.clear();
    },
  };

  seedOccurrence(input: {
    taskId: string;
    childId: string;
    day?: string;
    status?: Occurrence['status'];
  }): Occurrence {
    const task = this.tasks.get(input.taskId)?.task;
    const occurrence: Occurrence = {
      id: this.uuid(),
      taskId: input.taskId,
      childId: input.childId,
      day: input.day ?? this.today(),
      status: input.status ?? 'PENDING',
      position: 0,
      currentStep: 0,
      pointsSnapshot: (task?.points ?? 0) as Points,
      titleSnapshot: task?.title ?? 'Tarefa',
    };
    this.occurrences.set(occurrence.id, occurrence);
    return occurrence;
  }

  dayAfter(days: number): string {
    return addDays(this.today(), days);
  }
}
