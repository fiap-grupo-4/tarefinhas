import type { CurrentSession } from '@app/application';

/** The person, and the family when there is one, that a signed-in session belongs to. */
export interface SessionOwner {
  userId: string;
  familyId: string | undefined;
}

export function ownerOf(session: CurrentSession | undefined): SessionOwner | undefined {
  if (!session || !('user' in session)) return undefined;
  return {
    userId: session.user.id,
    familyId: 'familyId' in session ? session.familyId : undefined,
  };
}

/**
 * Sign-out, another person, or a family that is gone: what the previous owner loaded or asked for
 * must not reach the next screen. Signing in or joining a family does not end anything: the toasts
 * of an invite or a new password are followed by the very session they start.
 */
export function ownerEnded(previous: SessionOwner | undefined, next: SessionOwner | undefined) {
  if (!previous) return false;
  if (!next || next.userId !== previous.userId) return true;
  return previous.familyId !== undefined && previous.familyId !== next.familyId;
}
