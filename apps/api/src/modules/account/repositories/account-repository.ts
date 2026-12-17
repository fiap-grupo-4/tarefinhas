import type { Invite, PairingCode, PinAttemptState } from '@app/domain';
import { sql } from 'kysely';
import type { Actor } from '../../../shared/actor';
import type { DbExecutor } from '../../../shared/db';

export interface ChildSummary {
  id: string;
  familyId: string;
  nickname: string;
  avatar: string;
  archived: boolean;
}

export interface PinRecord extends PinAttemptState {
  pinHash?: string | undefined;
}

export interface InviteRecord extends Invite {
  email?: string | undefined;
  createdAt: Date;
}

export interface AccountRepository {
  resolveActor(userId: string, isAnonymous: boolean): Promise<Actor>;
  isChildOfFamily(childId: string, familyId: string): Promise<boolean>;
  findChild(childId: string): Promise<ChildSummary | undefined>;
  getPin(familyId: string, options?: { forUpdate?: boolean }): Promise<PinRecord | undefined>;
  savePinHash(familyId: string, pinHash: string): Promise<void>;
  savePinAttempts(familyId: string, state: PinAttemptState): Promise<void>;
  invalidatePairingCodes(childId: string, now: Date): Promise<void>;
  insertPairingCode(input: {
    familyId: string;
    childId: string;
    codeHash: string;
    createdBy: string;
    expiresAt: Date;
  }): Promise<void>;
  findPairingCode(
    codeHash: string,
    options?: { forUpdate?: boolean },
  ): Promise<PairingCode | undefined>;
  markPairingCodeUsed(id: string, usedAt: Date): Promise<void>;
  linkDevice(input: { familyId: string; childId: string; authUserId: string }): Promise<string>;
  revokeDevice(deviceId: string, familyId: string, now: Date): Promise<boolean>;
  insertInvite(input: {
    familyId: string;
    createdBy: string;
    email?: string | undefined;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<string>;
  findInviteByTokenHash(
    tokenHash: string,
    options?: { forUpdate?: boolean },
  ): Promise<InviteRecord | undefined>;
  findInvite(id: string, options?: { forUpdate?: boolean }): Promise<InviteRecord | undefined>;
  listInvites(familyId: string): Promise<InviteRecord[]>;
  saveInviteDecision(invite: Invite): Promise<void>;
  insertGuardian(input: {
    familyId: string;
    authUserId: string;
    displayName: string;
  }): Promise<string>;
  listDeviceUsers(familyId: string): Promise<string[]>;
  deleteFamily(familyId: string): Promise<void>;
}

function toInvite(row: {
  id: string;
  familyId: string;
  createdBy: string;
  email: string | null;
  expiresAt: Date;
  acceptedAt: Date | null;
  acceptedBy: string | null;
  cancelledAt: Date | null;
  createdAt: Date;
}): InviteRecord {
  return {
    id: row.id,
    familyId: row.familyId,
    createdBy: row.createdBy,
    email: row.email ?? undefined,
    expiresAt: new Date(row.expiresAt),
    acceptedAt: row.acceptedAt ? new Date(row.acceptedAt) : undefined,
    acceptedBy: row.acceptedBy ?? undefined,
    cancelledAt: row.cancelledAt ? new Date(row.cancelledAt) : undefined,
    createdAt: new Date(row.createdAt),
  };
}

const inviteColumns = [
  'id',
  'familyId',
  'createdBy',
  'email',
  'expiresAt',
  'acceptedAt',
  'acceptedBy',
  'cancelledAt',
  'createdAt',
] as const;

export function createAccountRepository(db: DbExecutor): AccountRepository {
  return {
    async resolveActor(userId, isAnonymous) {
      const guardian = await db
        .selectFrom('guardian')
        .select(['id', 'familyId'])
        .where('authUserId', '=', userId)
        .executeTakeFirst();
      if (guardian)
        return { role: 'GUARDIAN', userId, familyId: guardian.familyId, guardianId: guardian.id };
      const device = await db
        .selectFrom('childDevice as d')
        .innerJoin('child as c', 'c.id', 'd.childId')
        .select(['d.id', 'd.childId', 'd.familyId'])
        .where('d.authUserId', '=', userId)
        .where('d.revokedAt', 'is', null)
        .where('c.archived', '=', false)
        .executeTakeFirst();
      if (device) {
        return {
          role: 'CHILD',
          userId,
          familyId: device.familyId,
          childId: device.childId,
          deviceId: device.id,
        };
      }
      return { role: 'UNLINKED', userId, isAnonymous };
    },

    async isChildOfFamily(childId, familyId) {
      const row = await db
        .selectFrom('child')
        .select('id')
        .where('id', '=', childId)
        .where('familyId', '=', familyId)
        .where('archived', '=', false)
        .executeTakeFirst();
      return row !== undefined;
    },

    async findChild(childId) {
      return db
        .selectFrom('child')
        .select(['id', 'familyId', 'nickname', 'avatar', 'archived'])
        .where('id', '=', childId)
        .executeTakeFirst();
    },

    async getPin(familyId, options) {
      let query = db
        .selectFrom('family')
        .select(['guardianPinHash', 'pinFailedAttempts', 'pinLockedUntil'])
        .where('id', '=', familyId);
      if (options?.forUpdate) query = query.forUpdate();
      const row = await query.executeTakeFirst();
      if (!row) return undefined;
      return {
        pinHash: row.guardianPinHash ?? undefined,
        failedAttempts: row.pinFailedAttempts,
        lockedUntil: row.pinLockedUntil ? new Date(row.pinLockedUntil) : undefined,
      };
    },

    async savePinHash(familyId, pinHash) {
      await db
        .updateTable('family')
        .set({ guardianPinHash: pinHash, pinFailedAttempts: 0, pinLockedUntil: null })
        .where('id', '=', familyId)
        .execute();
    },

    async savePinAttempts(familyId, state) {
      await db
        .updateTable('family')
        .set({ pinFailedAttempts: state.failedAttempts, pinLockedUntil: state.lockedUntil ?? null })
        .where('id', '=', familyId)
        .execute();
    },

    async invalidatePairingCodes(childId, now) {
      await db
        .updateTable('pairingCode')
        .set({ usedAt: now })
        .where('childId', '=', childId)
        .where('usedAt', 'is', null)
        .execute();
    },

    async insertPairingCode(input) {
      await db.insertInto('pairingCode').values(input).execute();
    },

    async findPairingCode(codeHash, options) {
      let query = db
        .selectFrom('pairingCode')
        .select(['id', 'childId', 'familyId', 'expiresAt', 'usedAt'])
        .where('codeHash', '=', codeHash)
        .where('usedAt', 'is', null)
        .orderBy('createdAt', 'desc');
      if (options?.forUpdate) query = query.forUpdate();
      const row = await query.executeTakeFirst();
      return row
        ? {
            id: row.id,
            childId: row.childId,
            familyId: row.familyId,
            expiresAt: new Date(row.expiresAt),
            usedAt: row.usedAt ? new Date(row.usedAt) : undefined,
          }
        : undefined;
    },

    async markPairingCodeUsed(id, usedAt) {
      await db.updateTable('pairingCode').set({ usedAt }).where('id', '=', id).execute();
    },

    async linkDevice(input) {
      const row = await db
        .insertInto('childDevice')
        .values(input)
        .onConflict((oc) =>
          oc.column('authUserId').doUpdateSet({
            childId: input.childId,
            familyId: input.familyId,
            revokedAt: null,
            createdAt: sql`now()`,
          }),
        )
        .returning('id')
        .executeTakeFirstOrThrow();
      return row.id;
    },

    async revokeDevice(deviceId, familyId, now) {
      const result = await db
        .updateTable('childDevice')
        .set({ revokedAt: now })
        .where('id', '=', deviceId)
        .where('familyId', '=', familyId)
        .where('revokedAt', 'is', null)
        .executeTakeFirst();
      return Number(result.numUpdatedRows) > 0;
    },

    async insertInvite(input) {
      const row = await db
        .insertInto('invite')
        .values({ ...input, email: input.email ?? null })
        .returning('id')
        .executeTakeFirstOrThrow();
      return row.id;
    },

    async findInviteByTokenHash(tokenHash, options) {
      let query = db.selectFrom('invite').select(inviteColumns).where('tokenHash', '=', tokenHash);
      if (options?.forUpdate) query = query.forUpdate();
      const row = await query.executeTakeFirst();
      return row ? toInvite(row) : undefined;
    },

    async findInvite(id, options) {
      let query = db.selectFrom('invite').select(inviteColumns).where('id', '=', id);
      if (options?.forUpdate) query = query.forUpdate();
      const row = await query.executeTakeFirst();
      return row ? toInvite(row) : undefined;
    },

    async listInvites(familyId) {
      const rows = await db
        .selectFrom('invite')
        .select(inviteColumns)
        .where('familyId', '=', familyId)
        .orderBy('createdAt', 'desc')
        .execute();
      return rows.map(toInvite);
    },

    async saveInviteDecision(invite) {
      await db
        .updateTable('invite')
        .set({
          acceptedAt: invite.acceptedAt ?? null,
          acceptedBy: invite.acceptedBy ?? null,
          cancelledAt: invite.cancelledAt ?? null,
        })
        .where('id', '=', invite.id)
        .execute();
    },

    async insertGuardian(input) {
      const row = await db
        .insertInto('guardian')
        .values(input)
        .returning('id')
        .executeTakeFirstOrThrow();
      return row.id;
    },

    async listDeviceUsers(familyId) {
      const rows = await db
        .selectFrom('childDevice')
        .select('authUserId')
        .where('familyId', '=', familyId)
        .execute();
      return rows.map((row) => row.authUserId);
    },

    async deleteFamily(familyId) {
      await db.deleteFrom('family').where('id', '=', familyId).execute();
    },
  };
}
