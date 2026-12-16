import type { Invite, PairingCode, PinAttemptState } from '@app/domain';
import type { Actor } from '../../../shared/actor';
import type {
  AccountRepository,
  ChildSummary,
  InviteRecord,
  PinRecord,
} from './account-repository';

interface StoredPairingCode extends PairingCode {
  codeHash: string;
}

export class InMemoryAccountRepository implements AccountRepository {
  readonly guardians: { id: string; familyId: string; authUserId: string; displayName: string }[] =
    [];
  readonly devices: {
    id: string;
    familyId: string;
    childId: string;
    authUserId: string;
    revokedAt?: Date;
  }[] = [];
  readonly children = new Map<string, ChildSummary>();
  readonly pins = new Map<string, PinRecord>();
  readonly pairingCodes: StoredPairingCode[] = [];
  readonly invites: (InviteRecord & { tokenHash: string })[] = [];
  readonly deletedFamilies: string[] = [];
  private sequence = 0;

  private nextId(prefix: string) {
    this.sequence += 1;
    return `${prefix}-${this.sequence}`;
  }

  async resolveActor(userId: string, isAnonymous: boolean): Promise<Actor> {
    const guardian = this.guardians.find((entry) => entry.authUserId === userId);
    if (guardian)
      return { role: 'GUARDIAN', userId, familyId: guardian.familyId, guardianId: guardian.id };
    const device = this.devices.find((entry) => entry.authUserId === userId && !entry.revokedAt);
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
  }

  async isChildOfFamily(childId: string, familyId: string) {
    const child = this.children.get(childId);
    return child !== undefined && child.familyId === familyId && !child.archived;
  }

  async findChild(childId: string) {
    return this.children.get(childId);
  }

  async getPin(familyId: string) {
    return this.pins.get(familyId) ?? { failedAttempts: 0 };
  }

  async savePinHash(familyId: string, pinHash: string) {
    this.pins.set(familyId, { pinHash, failedAttempts: 0 });
  }

  async savePinAttempts(familyId: string, state: PinAttemptState) {
    this.pins.set(familyId, {
      ...this.pins.get(familyId),
      ...state,
      lockedUntil: state.lockedUntil,
    });
  }

  async invalidatePairingCodes(childId: string, now: Date) {
    for (const code of this.pairingCodes)
      if (code.childId === childId && !code.usedAt) code.usedAt = now;
  }

  async insertPairingCode(input: {
    familyId: string;
    childId: string;
    codeHash: string;
    expiresAt: Date;
  }) {
    this.pairingCodes.push({ id: this.nextId('code'), ...input });
  }

  async findPairingCode(codeHash: string) {
    return this.pairingCodes.find((code) => code.codeHash === codeHash && !code.usedAt);
  }

  async markPairingCodeUsed(id: string, usedAt: Date) {
    const code = this.pairingCodes.find((entry) => entry.id === id);
    if (code) code.usedAt = usedAt;
  }

  async linkDevice(input: { familyId: string; childId: string; authUserId: string }) {
    const id = this.nextId('device');
    this.devices.push({ id, ...input });
    return id;
  }

  async revokeDevice(deviceId: string, familyId: string, now: Date) {
    const device = this.devices.find(
      (entry) => entry.id === deviceId && entry.familyId === familyId,
    );
    if (!device || device.revokedAt) return false;
    device.revokedAt = now;
    return true;
  }

  async insertInvite(input: {
    familyId: string;
    createdBy: string;
    email?: string | undefined;
    tokenHash: string;
    expiresAt: Date;
  }) {
    const id = this.nextId('invite');
    this.invites.push({ id, ...input, createdAt: new Date() });
    return id;
  }

  async findInviteByTokenHash(tokenHash: string) {
    return this.invites.find((invite) => invite.tokenHash === tokenHash);
  }

  async findInvite(id: string) {
    return this.invites.find((invite) => invite.id === id);
  }

  async listInvites(familyId: string) {
    return this.invites.filter((invite) => invite.familyId === familyId);
  }

  async saveInviteDecision(invite: Invite) {
    const stored = this.invites.find((entry) => entry.id === invite.id);
    if (stored) Object.assign(stored, invite);
  }

  async insertGuardian(input: { familyId: string; authUserId: string; displayName: string }) {
    const id = this.nextId('guardian');
    this.guardians.push({ id, ...input });
    return id;
  }

  async listDeviceUsers(familyId: string) {
    return this.devices
      .filter((device) => device.familyId === familyId)
      .map((device) => device.authUserId);
  }

  async deleteFamily(familyId: string) {
    this.deletedFamilies.push(familyId);
  }
}
