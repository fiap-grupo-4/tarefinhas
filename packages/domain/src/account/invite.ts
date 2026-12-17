import { addMinutes, businessRules, DomainError, fail, ok, type Result } from '../shared';

export interface Invite {
  id: string;
  familyId: string;
  createdBy: string;
  email?: string | undefined;
  expiresAt: Date;
  acceptedAt?: Date | undefined;
  acceptedBy?: string | undefined;
  cancelledAt?: Date | undefined;
}

export type InviteStatus = 'PENDING' | 'ACCEPTED' | 'CANCELLED' | 'EXPIRED';

export function createInvite(input: {
  id: string;
  familyId: string;
  createdBy: string;
  email?: string | undefined;
  now: Date;
}): Invite {
  return {
    id: input.id,
    familyId: input.familyId,
    createdBy: input.createdBy,
    email: input.email,
    expiresAt: addMinutes(input.now, businessRules.invite.validityDays * 24 * 60),
  };
}

export function inviteStatus(invite: Invite, now: Date): InviteStatus {
  if (invite.acceptedAt) return 'ACCEPTED';
  if (invite.cancelledAt) return 'CANCELLED';
  if (invite.expiresAt.getTime() <= now.getTime()) return 'EXPIRED';
  return 'PENDING';
}

function ensurePending(invite: Invite, now: Date): Result<Invite, DomainError> {
  const status = inviteStatus(invite, now);
  if (status === 'ACCEPTED') {
    return fail(new DomainError('INVITE_ALREADY_USED', 'Invite was already used'));
  }
  if (status === 'CANCELLED') {
    return fail(new DomainError('INVITE_CANCELLED', 'Invite was cancelled'));
  }
  if (status === 'EXPIRED') return fail(new DomainError('INVITE_EXPIRED', 'Invite has expired'));
  return ok(invite);
}

export function acceptInvite(
  invite: Invite,
  acceptedBy: string,
  now: Date,
): Result<Invite, DomainError> {
  const pending = ensurePending(invite, now);
  return pending.success ? ok({ ...invite, acceptedAt: now, acceptedBy }) : pending;
}

export function cancelInvite(invite: Invite, now: Date): Result<Invite, DomainError> {
  const pending = ensurePending(invite, now);
  return pending.success ? ok({ ...invite, cancelledAt: now }) : pending;
}
