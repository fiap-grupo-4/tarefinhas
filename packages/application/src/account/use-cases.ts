import { isPairingCodeFormat, ok, fail, validateGuardianPin } from '@app/domain';
import type { ChildRepository } from '../children';
import { appError, fromDomain, type AppResult, type UseCase } from '../shared';
import type { PreferencesCache } from '../settings';
import { resolveActiveChild, storageFailed } from './active-child';
import type {
  AccountGateway,
  ActiveChildStore,
  AuthGateway,
  AuthUser,
  ChildProfile,
  CurrentSession,
  FamilyGateway,
  GuardianSummary,
  InviteSummary,
  RecoverySessionStore,
} from './ports';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

function validatePassword(password: string): AppResult<void> {
  return password.length < MIN_PASSWORD_LENGTH
    ? fail(appError('WEAK_PASSWORD', `Password needs at least ${MIN_PASSWORD_LENGTH} characters`))
    : ok(undefined);
}

// Absolute web or app deep-link URLs. The auth server still enforces its own allow list.
function isRedirectUrl(url: string): boolean {
  return (
    /^[a-z][a-z0-9+.-]*:\/\/\S+$/i.test(url) && !/^(javascript|data|vbscript|file):/i.test(url)
  );
}

// Device storage may throw. Best effort only where a lost write leaves the device as restricted as
// before; everywhere else the caller gets `storageFailed`.
async function bestEffort(write: () => Promise<void>): Promise<void> {
  try {
    await write();
  } catch {
    // The previous state stays.
  }
}

function validateCredentials(email: string, password: string): AppResult<void> {
  if (!emailPattern.test(email)) return fail(appError('INVALID_EMAIL', 'Email is invalid'));
  return validatePassword(password);
}

export interface CreateFamilyInput {
  email: string;
  password: string;
  displayName: string;
  familyName: string;
  acceptedTerms: boolean;
}

export class CreateFamily implements UseCase<
  CreateFamilyInput,
  { familyId: string; user: AuthUser }
> {
  constructor(private readonly deps: { auth: AuthGateway; families: FamilyGateway }) {}

  async execute(input: CreateFamilyInput) {
    if (!input.acceptedTerms)
      return fail(appError('TERMS_REQUIRED', 'Consent is required to create an account'));
    if (!input.displayName.trim() || !input.familyName.trim()) {
      return fail(appError('INVALID_FAMILY', 'Family and guardian names are required'));
    }
    const credentials = validateCredentials(input.email, input.password);
    if (!credentials.success) return credentials;
    const user = await this.deps.auth.signUp({ email: input.email, password: input.password });
    if (!user.success) return user;
    const family = await this.deps.families.createFamily({
      familyName: input.familyName.trim(),
      displayName: input.displayName.trim(),
    });
    return family.success ? ok({ familyId: family.data.familyId, user: user.data }) : family;
  }
}

export class SignIn implements UseCase<{ email: string; password: string }, AuthUser> {
  constructor(private readonly deps: { auth: AuthGateway; recovery: RecoverySessionStore }) {}

  async execute(input: { email: string; password: string }) {
    if (!emailPattern.test(input.email) || !input.password) {
      return fail(appError('INVALID_CREDENTIALS', 'Email or password is invalid'));
    }
    const signedIn = await this.deps.auth.signIn(input);
    if (!signedIn.success) return signedIn;
    await bestEffort(() => this.deps.recovery.set(undefined));
    return signedIn;
  }
}

// Child mode is left alone: it is suspended without a session and applies again on sign-in (RN-07).
export class SignOut implements UseCase<void, void> {
  constructor(
    private readonly deps: {
      auth: AuthGateway;
      recovery: RecoverySessionStore;
      preferences: PreferencesCache;
    },
  ) {}

  async execute() {
    const signedOut = await this.deps.auth.signOut();
    // A session that is still alive must stay a recovery session.
    if (signedOut.success) {
      await bestEffort(() => this.deps.recovery.set(undefined));
      await bestEffort(() => this.deps.preferences.clear());
    }
    return signedOut;
  }
}

/**
 * Leaves this device. The local mode still calls the server, to revoke the refresh token, but auth-js
 * removes the local session first: a failed call can leave the person signed out here. So the device
 * data is cleared on every path, and the outcome is decided by whether the session is really gone.
 */
export class SignOutOnThisDevice implements UseCase<void, void> {
  constructor(
    private readonly deps: {
      auth: AuthGateway;
      recovery: RecoverySessionStore;
      preferences: PreferencesCache;
    },
  ) {}

  async execute() {
    const signedOut = await this.deps.auth.signOut({ localOnly: true });
    await bestEffort(() => this.deps.recovery.set(undefined));
    await bestEffort(() => this.deps.preferences.clear());
    if (signedOut.success) return signedOut;
    const current = await this.deps.auth.currentUser();
    return current.success && current.data === undefined ? ok(undefined) : signedOut;
  }
}

export class RequestPasswordReset implements UseCase<
  { email: string; redirectTo?: string | undefined },
  void
> {
  constructor(private readonly auth: AuthGateway) {}

  async execute(input: { email: string; redirectTo?: string | undefined }) {
    if (!emailPattern.test(input.email)) return fail(appError('INVALID_EMAIL', 'Email is invalid'));
    if (input.redirectTo !== undefined && !isRedirectUrl(input.redirectTo)) {
      return fail(appError('INVALID_REDIRECT_URL', 'Redirect URL is invalid'));
    }
    return this.auth.requestPasswordReset(input.email, input.redirectTo);
  }
}

export class UpdatePassword implements UseCase<{ password: string }, void> {
  constructor(private readonly deps: { auth: AuthGateway; recovery: RecoverySessionStore }) {}

  async execute(input: { password: string }) {
    const password = validatePassword(input.password);
    if (!password.success) return password;
    const updated = await this.deps.auth.updatePassword(input.password);
    if (updated.success) await bestEffort(() => this.deps.recovery.set(undefined));
    return updated;
  }
}

// Child mode is left alone: after choosing the password, leaving it still takes the PIN (RN-07).
export class OpenRecoverySession implements UseCase<{ url: string }, AuthUser> {
  constructor(private readonly deps: { auth: AuthGateway; recovery: RecoverySessionStore }) {}

  async execute(input: { url: string }) {
    const session = await this.deps.auth.sessionFromRecoveryUrl(input.url);
    if (!session.success) return session;
    try {
      await this.deps.recovery.set(session.data.id);
    } catch {
      // Unmarked, this session would pass for a signed-in guardian.
      await this.deps.auth.signOut({ localOnly: true });
      return storageFailed();
    }
    return session;
  }
}

export class GetCurrentSession implements UseCase<void, CurrentSession> {
  constructor(
    private readonly deps: {
      auth: AuthGateway;
      families: FamilyGateway;
      recovery: RecoverySessionStore;
      activeChild: ActiveChildStore;
    },
  ) {}

  async execute() {
    const current = await this.deps.auth.currentUser();
    if (!current.success) return current;
    const user = current.data;
    if (!user) return ok<CurrentSession>({ status: 'SIGNED_OUT' });
    let recoveringUserId: string | undefined;
    try {
      recoveringUserId = await this.deps.recovery.get();
    } catch {
      return storageFailed();
    }
    if (recoveringUserId === user.id) {
      return ok<CurrentSession>({ status: 'PASSWORD_RECOVERY', user });
    }
    if (user.isAnonymous) {
      const paired = await this.deps.families.currentPairedChild();
      if (!paired.success) return paired;
      return ok<CurrentSession>(
        paired.data
          ? { status: 'CHILD_DEVICE', user, childId: paired.data.childId }
          : { status: 'NO_FAMILY', user },
      );
    }
    const guardian = await this.deps.families.currentGuardian();
    if (!guardian.success) return guardian;
    const guardianData = guardian.data;
    if (!guardianData) return ok<CurrentSession>({ status: 'NO_FAMILY', user });
    const childId = await resolveActiveChild({
      activeChild: this.deps.activeChild,
      familyOfSession: async () => ok(guardianData.familyId),
    });
    if (!childId.success) return childId;
    return ok<CurrentSession>(
      childId.data
        ? { status: 'CHILD_MODE', user, childId: childId.data, ...guardianData }
        : { status: 'GUARDIAN', user, ...guardianData },
    );
  }
}

export class SetGuardianPin implements UseCase<{ pin: string }, void> {
  constructor(private readonly account: AccountGateway) {}

  async execute(input: { pin: string }) {
    const pin = fromDomain(validateGuardianPin(input.pin));
    return pin.success ? this.account.setGuardianPin(pin.data) : pin;
  }
}

export class OpenChildMode implements UseCase<{ childId: string }, void> {
  constructor(
    private readonly deps: {
      children: ChildRepository;
      activeChild: ActiveChildStore;
      families: FamilyGateway;
    },
  ) {}

  async execute(input: { childId: string }) {
    const guardian = await this.deps.families.currentGuardian();
    if (!guardian.success) return guardian;
    if (!guardian.data) return fail(appError('FORBIDDEN', 'Only a guardian can open child mode'));
    const { familyId, hasPin } = guardian.data;
    if (!hasPin) return fail(appError('PIN_NOT_SET', 'Set a PIN before using child mode'));
    const found = await this.deps.children.get(input.childId);
    if (!found.success) return found;
    const child = found.data;
    if (!child || child.archived || child.familyId !== familyId) {
      return fail(appError('NOT_FOUND', 'Child not found'));
    }
    try {
      await this.deps.activeChild.set(familyId, child.id);
    } catch {
      return storageFailed();
    }
    return ok(undefined);
  }
}

export class ExitChildMode implements UseCase<{ pin: string }, void> {
  constructor(
    private readonly deps: {
      account: AccountGateway;
      activeChild: ActiveChildStore;
      families: FamilyGateway;
    },
  ) {}

  async execute(input: { pin: string }) {
    const pin = fromDomain(validateGuardianPin(input.pin));
    if (!pin.success) return pin;
    const guardian = await this.deps.families.currentGuardian();
    if (!guardian.success) return guardian;
    if (!guardian.data) return fail(appError('FORBIDDEN', 'Only a guardian can close child mode'));
    const verified = await this.deps.account.verifyGuardianPin(pin.data);
    if (!verified.success) return verified;
    try {
      await this.deps.activeChild.set(guardian.data.familyId, undefined);
    } catch {
      return storageFailed();
    }
    return ok(undefined);
  }
}

export class CreatePairingCode implements UseCase<
  { childId: string },
  { code: string; expiresAt: string }
> {
  constructor(private readonly account: AccountGateway) {}

  execute(input: { childId: string }) {
    return this.account.createPairingCode(input.childId);
  }
}

export class PairDevice implements UseCase<{ code: string }, ChildProfile> {
  constructor(private readonly deps: { auth: AuthGateway; account: AccountGateway }) {}

  async execute(input: { code: string }) {
    const code = input.code.replace(/\s/g, '');
    if (!isPairingCodeFormat(code))
      return fail(appError('PAIRING_CODE_INVALID', 'Pairing code is invalid'));
    const current = await this.deps.auth.currentUser();
    if (!current.success) return current;
    if (!current.data?.isAnonymous) {
      const session = await this.deps.auth.signInAnonymously();
      if (!session.success) return session;
    }
    return this.deps.account.redeemPairingCode(code);
  }
}

export class RevokeDevice implements UseCase<{ deviceId: string }, void> {
  constructor(private readonly account: AccountGateway) {}

  execute(input: { deviceId: string }) {
    return this.account.revokeDevice(input.deviceId);
  }
}

export class InviteGuardian implements UseCase<
  { email?: string | undefined },
  { id: string; url: string; expiresAt: string }
> {
  constructor(private readonly account: AccountGateway) {}

  async execute(input: { email?: string | undefined }) {
    const email = input.email?.trim() || undefined;
    if (email && !emailPattern.test(email))
      return fail(appError('INVALID_EMAIL', 'Email is invalid'));
    return this.account.createInvite(email);
  }
}

export class ListInvites implements UseCase<void, InviteSummary[]> {
  constructor(private readonly account: AccountGateway) {}

  execute() {
    return this.account.listInvites();
  }
}

export class CancelInvite implements UseCase<{ inviteId: string }, void> {
  constructor(private readonly account: AccountGateway) {}

  execute(input: { inviteId: string }) {
    return this.account.cancelInvite(input.inviteId);
  }
}

export class AcceptInvite implements UseCase<
  { token: string; displayName: string },
  { familyId: string }
> {
  constructor(private readonly account: AccountGateway) {}

  async execute(input: { token: string; displayName: string }) {
    const displayName = input.displayName.trim();
    if (!displayName) return fail(appError('INVALID_GUARDIAN', 'Display name is required'));
    return this.account.acceptInvite(input.token, displayName);
  }
}

export class ListGuardians implements UseCase<void, GuardianSummary[]> {
  constructor(private readonly families: FamilyGateway) {}

  async execute() {
    return this.families.listGuardians();
  }
}

export class DeleteFamily implements UseCase<{ pin: string; confirmation: boolean }, void> {
  constructor(
    private readonly deps: {
      account: AccountGateway;
      auth: AuthGateway;
      preferences: PreferencesCache;
      families: FamilyGateway;
      activeChild: ActiveChildStore;
      recovery: RecoverySessionStore;
    },
  ) {}

  async execute(input: { pin: string; confirmation: boolean }) {
    if (!input.confirmation)
      return fail(appError('CONFIRMATION_REQUIRED', 'Deletion must be confirmed'));
    const pin = fromDomain(validateGuardianPin(input.pin));
    if (!pin.success) return pin;
    // Read before deleting. Without it the entry stays behind, where it applies to nobody.
    const guardian = await this.deps.families.currentGuardian();
    const familyId = guardian.success ? guardian.data?.familyId : undefined;
    const deleted = await this.deps.account.deleteFamily(pin.data);
    if (!deleted.success) return deleted;
    if (familyId) await bestEffort(() => this.deps.activeChild.set(familyId, undefined));
    await bestEffort(() => this.deps.recovery.set(undefined));
    await bestEffort(() => this.deps.preferences.clear());
    // The family is gone; the guardians' logins (e-mail and password) are not deleted. This stays
    // a success even if signing out reports a failure: the local session is dropped without
    // depending on the server.
    await this.deps.auth.signOut({ localOnly: true });
    return deleted;
  }
}
