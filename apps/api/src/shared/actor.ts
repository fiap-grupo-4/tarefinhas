import { z } from 'zod';
import { ApiError } from './http-error';

export const ACTIVE_CHILD_HEADER = 'x-active-child-id';

export const activeChildHeaders = z.object({
  [ACTIVE_CHILD_HEADER]: z.uuid().optional(),
});

export type Actor =
  | {
      role: 'GUARDIAN';
      userId: string;
      familyId: string;
      guardianId: string;
      activeChildId?: string | undefined;
    }
  | { role: 'CHILD'; userId: string; familyId: string; childId: string; deviceId: string }
  | { role: 'UNLINKED'; userId: string; isAnonymous: boolean };

export interface GuardianContext {
  userId: string;
  familyId: string;
  guardianId: string;
}

export interface ChildContext {
  userId: string;
  familyId: string;
  childId: string;
  mode: 'PAIRED_DEVICE' | 'CHILD_MODE';
}

export function requireGuardian(actor: Actor | undefined): GuardianContext {
  if (!actor) throw ApiError.unauthorized();
  if (actor.role !== 'GUARDIAN') throw ApiError.forbidden('Only guardians can perform this action');
  return { userId: actor.userId, familyId: actor.familyId, guardianId: actor.guardianId };
}

export function requireChild(actor: Actor | undefined): ChildContext {
  if (!actor) throw ApiError.unauthorized();
  if (actor.role === 'CHILD') {
    return {
      userId: actor.userId,
      familyId: actor.familyId,
      childId: actor.childId,
      mode: 'PAIRED_DEVICE',
    };
  }
  if (actor.role === 'GUARDIAN' && actor.activeChildId) {
    return {
      userId: actor.userId,
      familyId: actor.familyId,
      childId: actor.activeChildId,
      mode: 'CHILD_MODE',
    };
  }
  throw ApiError.forbidden('This action belongs to the child area');
}

export function requireUser(actor: Actor | undefined): Actor {
  if (!actor) throw ApiError.unauthorized();
  return actor;
}

export type ChildMembershipCheck = (childId: string, familyId: string) => Promise<boolean>;

export async function requireChildAccess(
  actor: Actor | undefined,
  childId: string,
  isChildOfFamily: ChildMembershipCheck,
): Promise<{ familyId: string }> {
  const current = requireUser(actor);
  if (current.role === 'CHILD' && current.childId === childId)
    return { familyId: current.familyId };
  if (current.role === 'GUARDIAN' && (await isChildOfFamily(childId, current.familyId))) {
    return { familyId: current.familyId };
  }
  throw ApiError.forbidden('This child profile is not available');
}
