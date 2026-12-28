import type { AppResult } from '../shared';

export interface AuthUser {
  id: string;
  email?: string | undefined;
  isAnonymous: boolean;
}

export interface AuthGateway {
  signUp(input: { email: string; password: string }): Promise<AppResult<AuthUser>>;
  signIn(input: { email: string; password: string }): Promise<AppResult<AuthUser>>;
  signInAnonymously(): Promise<AppResult<AuthUser>>;
  /** `localOnly` drops the session of this device without depending on the server. */
  signOut(options?: { localOnly?: boolean }): Promise<AppResult<void>>;
  requestPasswordReset(email: string, redirectTo?: string): Promise<AppResult<void>>;
  updatePassword(password: string): Promise<AppResult<void>>;
  /**
   * Signs in with the URL the recovery link landed on. Only the device that asked for the link can
   * open it (RECOVERY_LINK_OTHER_DEVICE otherwise). Fails with RECOVERY_LINK_EXPIRED for an expired
   * or used link and RECOVERY_LINK_INVALID for anything else that is not one.
   */
  sessionFromRecoveryUrl(url: string): Promise<AppResult<AuthUser>>;
  /** `undefined` when signed out; a failure when that cannot be told. */
  currentUser(): Promise<AppResult<AuthUser | undefined>>;
}

/** Remembers on the device which account still has to choose a new password. */
export interface RecoverySessionStore {
  get(): Promise<string | undefined>;
  set(userId: string | undefined): Promise<void>;
}

export interface GuardianSummary {
  id: string;
  displayName: string;
  isCurrentUser: boolean;
}

export interface CurrentGuardian {
  guardianId: string;
  displayName: string;
  familyId: string;
  /** Child mode can only be opened once the family has a PIN. */
  hasPin: boolean;
}

export type CurrentSession =
  | { status: 'SIGNED_OUT' }
  /** Signed in from a recovery link: ask for the new password. */
  | { status: 'PASSWORD_RECOVERY'; user: AuthUser }
  | { status: 'NO_FAMILY'; user: AuthUser }
  /** A device paired to a child, without a guardian. */
  | { status: 'CHILD_DEVICE'; user: AuthUser; childId: string }
  | ({ status: 'GUARDIAN'; user: AuthUser } & CurrentGuardian)
  /** A guardian session on a device in child mode: show the child area until the PIN is given. */
  | ({ status: 'CHILD_MODE'; user: AuthUser; childId: string } & CurrentGuardian);

export interface FamilyGateway {
  /** `undefined` unless this session is a child device with a pairing that was not revoked. */
  currentPairedChild(): Promise<AppResult<{ childId: string } | undefined>>;
  /** `undefined` when the signed-in account is not a guardian of any family. */
  currentGuardian(): Promise<AppResult<CurrentGuardian | undefined>>;
  createFamily(input: {
    familyName: string;
    displayName: string;
  }): Promise<AppResult<{ familyId: string }>>;
  listGuardians(): Promise<AppResult<GuardianSummary[]>>;
}

export interface ChildProfile {
  childId: string;
  familyId: string;
  nickname: string;
  avatar: string;
}

export type InviteStatus = 'PENDING' | 'ACCEPTED' | 'CANCELLED' | 'EXPIRED';

export interface InviteSummary {
  id: string;
  email?: string | undefined;
  status: InviteStatus;
  expiresAt: string;
  createdAt: string;
}

export interface AccountGateway {
  setGuardianPin(pin: string): Promise<AppResult<void>>;
  verifyGuardianPin(pin: string): Promise<AppResult<void>>;
  createPairingCode(childId: string): Promise<AppResult<{ code: string; expiresAt: string }>>;
  redeemPairingCode(code: string): Promise<AppResult<ChildProfile>>;
  revokeDevice(deviceId: string): Promise<AppResult<void>>;
  createInvite(
    email: string | undefined,
  ): Promise<AppResult<{ id: string; url: string; expiresAt: string }>>;
  listInvites(): Promise<AppResult<InviteSummary[]>>;
  cancelInvite(inviteId: string): Promise<AppResult<void>>;
  acceptInvite(token: string, displayName: string): Promise<AppResult<{ familyId: string }>>;
  deleteFamily(pin: string): Promise<AppResult<void>>;
}

/**
 * Child mode per family, kept on the device. A family's entry only applies while one of its
 * guardians is signed in, and is removed only with the PIN or with the family itself (RN-07).
 */
export interface ActiveChildStore {
  /** Marked child by family id. Rejects when it cannot be read. */
  all(): Promise<Record<string, string>>;
  set(familyId: string, childId: string | undefined): Promise<void>;
}
