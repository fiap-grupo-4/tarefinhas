import {
  acceptInvite,
  cancelInvite,
  createInvite,
  DomainError,
  ensurePinNotLocked,
  fail,
  generatePairingCode,
  inviteStatus,
  isPairingCodeFormat,
  ok,
  pairingCodeExpiry,
  redeemPairingCode,
  registerPinAttempt,
  validateGuardianPin,
  type InviteStatus,
  type Result,
} from '@app/domain';
import type { Actor, GuardianContext } from '../../../shared/actor';
import type { AuthAdmin } from '../../../shared/auth-admin';
import type { Clock } from '../../../shared/clock';
import {
  hashSecret,
  randomToken,
  secureRandomInt,
  sha256,
  verifySecret,
} from '../../../shared/crypto';
import type { UnitOfWork } from '../../../shared/db';
import type { StorageGateway } from '../../../shared/storage';
import type { AccountRepository } from '../repositories/account-repository';

export interface AccountRepositories {
  account: AccountRepository;
}

export interface InviteView {
  id: string;
  email?: string | undefined;
  status: InviteStatus;
  expiresAt: string;
  createdAt: string;
}

const forbidden = (message: string) => fail(new DomainError('FORBIDDEN', message));

export function createAccountUseCases(deps: {
  uow: UnitOfWork<AccountRepositories>;
  clock: Clock;
  storage: StorageGateway;
  authAdmin: AuthAdmin;
  publicWebUrl: string;
}) {
  async function verifyPin(
    guardian: GuardianContext,
    pin: string,
  ): Promise<Result<void, DomainError>> {
    return deps.uow.transaction(async ({ account }) => {
      const now = deps.clock.now();
      const state = await account.getPin(guardian.familyId, { forUpdate: true });
      if (!state?.pinHash)
        return fail(new DomainError('INVALID_PIN', 'The guardian PIN was not defined yet'));
      const unlocked = ensurePinNotLocked(state, now);
      if (!unlocked.success) return unlocked;
      const valid = validateGuardianPin(pin).success && (await verifySecret(pin, state.pinHash));
      await account.savePinAttempts(guardian.familyId, registerPinAttempt(state, valid, now));
      return valid ? ok(undefined) : fail(new DomainError('INVALID_PIN', 'The PIN does not match'));
    });
  }

  return {
    async setGuardianPin(
      guardian: GuardianContext,
      pin: string,
    ): Promise<Result<void, DomainError>> {
      const valid = validateGuardianPin(pin);
      if (!valid.success) return valid;
      await deps.uow.read.account.savePinHash(guardian.familyId, await hashSecret(pin));
      return ok(undefined);
    },

    verifyPin,

    async createPairingCode(
      guardian: GuardianContext,
      childId: string,
    ): Promise<Result<{ code: string; expiresAt: string }, DomainError>> {
      return deps.uow.transaction(async ({ account }) => {
        const child = await account.findChild(childId);
        if (!child || child.familyId !== guardian.familyId || child.archived) {
          return fail(new DomainError('NOT_FOUND', 'Child not found'));
        }
        const now = deps.clock.now();
        const code = generatePairingCode(secureRandomInt);
        const expiresAt = pairingCodeExpiry(now);
        await account.invalidatePairingCodes(childId, now);
        await account.insertPairingCode({
          familyId: guardian.familyId,
          childId,
          codeHash: sha256(code),
          createdBy: guardian.guardianId,
          expiresAt,
        });
        return ok({ code, expiresAt: expiresAt.toISOString() });
      });
    },

    async redeemPairingCode(
      actor: Actor,
      code: string,
    ): Promise<
      Result<{ childId: string; familyId: string; nickname: string; avatar: string }, DomainError>
    > {
      if (actor.role !== 'UNLINKED' || !actor.isAnonymous) {
        return forbidden('Pairing requires a new anonymous device session');
      }
      if (!isPairingCodeFormat(code)) {
        return fail(new DomainError('PAIRING_CODE_INVALID', 'Pairing code is invalid'));
      }
      return deps.uow.transaction(async ({ account }) => {
        const now = deps.clock.now();
        const redeemed = redeemPairingCode(
          await account.findPairingCode(sha256(code), { forUpdate: true }),
          now,
        );
        if (!redeemed.success) return redeemed;
        const child = await account.findChild(redeemed.data.childId);
        if (!child || child.archived)
          return fail(new DomainError('PAIRING_CODE_INVALID', 'Pairing code is invalid'));
        await account.markPairingCodeUsed(redeemed.data.id, now);
        await account.linkDevice({
          familyId: child.familyId,
          childId: child.id,
          authUserId: actor.userId,
        });
        return ok({
          childId: child.id,
          familyId: child.familyId,
          nickname: child.nickname,
          avatar: child.avatar,
        });
      });
    },

    async revokeDevice(
      guardian: GuardianContext,
      deviceId: string,
    ): Promise<Result<void, DomainError>> {
      const revoked = await deps.uow.read.account.revokeDevice(
        deviceId,
        guardian.familyId,
        deps.clock.now(),
      );
      return revoked ? ok(undefined) : fail(new DomainError('NOT_FOUND', 'Device not found'));
    },

    async createInvite(
      guardian: GuardianContext,
      email: string | undefined,
    ): Promise<Result<{ id: string; token: string; url: string; expiresAt: string }, DomainError>> {
      const token = randomToken();
      const draft = createInvite({
        id: 'pending',
        familyId: guardian.familyId,
        createdBy: guardian.guardianId,
        email,
        now: deps.clock.now(),
      });
      const id = await deps.uow.read.account.insertInvite({
        familyId: draft.familyId,
        createdBy: draft.createdBy,
        email: draft.email,
        tokenHash: sha256(token),
        expiresAt: draft.expiresAt,
      });
      return ok({
        id,
        token,
        url: `${deps.publicWebUrl.replace(/\/$/, '')}/convite/${token}`,
        expiresAt: draft.expiresAt.toISOString(),
      });
    },

    async listInvites(guardian: GuardianContext): Promise<InviteView[]> {
      const now = deps.clock.now();
      const invites = await deps.uow.read.account.listInvites(guardian.familyId);
      return invites.map((invite) => ({
        id: invite.id,
        email: invite.email,
        status: inviteStatus(invite, now),
        expiresAt: invite.expiresAt.toISOString(),
        createdAt: invite.createdAt.toISOString(),
      }));
    },

    async cancelInvite(
      guardian: GuardianContext,
      inviteId: string,
    ): Promise<Result<void, DomainError>> {
      return deps.uow.transaction(async ({ account }) => {
        const invite = await account.findInvite(inviteId, { forUpdate: true });
        if (!invite || invite.familyId !== guardian.familyId) {
          return fail(new DomainError('NOT_FOUND', 'Invite not found'));
        }
        const cancelled = cancelInvite(invite, deps.clock.now());
        if (!cancelled.success) return cancelled;
        await account.saveInviteDecision(cancelled.data);
        return ok(undefined);
      });
    },

    async acceptInvite(
      actor: Actor,
      token: string,
      displayName: string,
    ): Promise<Result<{ familyId: string; guardianId: string }, DomainError>> {
      if (actor.role !== 'UNLINKED' || actor.isAnonymous) {
        return forbidden('Only a registered account without a family can accept an invite');
      }
      return deps.uow.transaction(async ({ account }) => {
        const invite = await account.findInviteByTokenHash(sha256(token), { forUpdate: true });
        if (!invite) return fail(new DomainError('NOT_FOUND', 'Invite not found'));
        const accepted = acceptInvite(invite, actor.userId, deps.clock.now());
        if (!accepted.success) return accepted;
        const guardianId = await account.insertGuardian({
          familyId: invite.familyId,
          authUserId: actor.userId,
          displayName,
        });
        await account.saveInviteDecision(accepted.data);
        return ok({ familyId: invite.familyId, guardianId });
      });
    },

    async deleteFamily(guardian: GuardianContext, pin: string): Promise<Result<void, DomainError>> {
      const verified = await verifyPin(guardian, pin);
      if (!verified.success) return verified;
      const deviceUsers = await deps.uow.read.account.listDeviceUsers(guardian.familyId);
      await deps.storage.removeFolder(guardian.familyId);
      await deps.uow.read.account.deleteFamily(guardian.familyId);
      for (const userId of deviceUsers) await deps.authAdmin.deleteUser(userId);
      return ok(undefined);
    },
  };
}

export type AccountUseCases = ReturnType<typeof createAccountUseCases>;
