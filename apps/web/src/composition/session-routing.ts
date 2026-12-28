import type { CurrentSession } from '@app/application';

export type FamilyAccess =
  | { kind: 'allow' }
  | { kind: 'redirect'; to: string }
  | { kind: 'child-mode' }
  | { kind: 'child-device' };

const redirect = (to: string): FamilyAccess => ({ kind: 'redirect', to });

/** Who may see the guardian area: only a guardian with a PIN, outside child mode. */
export function familyAccess(session: CurrentSession, path: string): FamilyAccess {
  switch (session.status) {
    case 'GUARDIAN':
      return session.hasPin ? { kind: 'allow' } : redirect('/cadastro/pin');
    case 'SIGNED_OUT':
      return redirect(`/entrar?next=${encodeURIComponent(path)}`);
    case 'NO_FAMILY':
      return session.user.isAnonymous ? { kind: 'child-device' } : redirect('/cadastro');
    case 'PASSWORD_RECOVERY':
      return redirect('/nova-senha');
    case 'CHILD_MODE':
      return { kind: 'child-mode' };
    case 'CHILD_DEVICE':
      return { kind: 'child-device' };
  }
}
