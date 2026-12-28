import type { CurrentSession } from '@app/application';
import { describe, expect, it } from 'vitest';
import { familyAccess } from './session-routing';

const user = { id: 'u1', email: 'ana@demo.dev', isAnonymous: false };
const guardian = { guardianId: 'g1', displayName: 'Ana', familyId: 'f1', hasPin: true };

describe('familyAccess', () => {
  it('lets only a guardian in', () => {
    expect(familyAccess({ status: 'GUARDIAN', user, ...guardian }, '/painel')).toEqual({
      kind: 'allow',
    });
  });

  it.each<[CurrentSession, string]>([
    [{ status: 'SIGNED_OUT' }, '/entrar?next=%2Ftarefas'],
    [{ status: 'NO_FAMILY', user }, '/cadastro'],
    [{ status: 'PASSWORD_RECOVERY', user }, '/nova-senha'],
    [{ status: 'GUARDIAN', user, ...guardian, hasPin: false }, '/cadastro/pin'],
  ])('sends %o to %s', (session, to) => {
    expect(familyAccess(session, '/tarefas')).toEqual({ kind: 'redirect', to });
  });

  it('keeps child mode and child devices out without sending them anywhere', () => {
    expect(
      familyAccess({ status: 'CHILD_MODE', user, childId: 'c1', ...guardian }, '/painel'),
    ).toEqual({ kind: 'child-mode' });
    expect(familyAccess({ status: 'CHILD_DEVICE', user, childId: 'c1' }, '/painel')).toEqual({
      kind: 'child-device',
    });
    // An anonymous account is a child device even before pairing: it never creates a family.
    expect(
      familyAccess({ status: 'NO_FAMILY', user: { id: 'a', isAnonymous: true } }, '/painel'),
    ).toEqual({ kind: 'child-device' });
  });
});
