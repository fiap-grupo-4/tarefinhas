import { describe, expect, it, vi } from 'vitest';
import { appError } from '../shared';
import { createSampleFamily, createUseCases } from '../testing';

const password = 'brand-new-pass';
const ana = { email: 'ana@exemplo.com', password };
const bia = { email: 'bia@exemplo.com', password };

/** Family A (Ana) with child mode on for Lia. */
async function setup() {
  const sample = createSampleFamily();
  const useCases = createUseCases(sample.backend);
  const { account } = useCases;
  await account.updatePassword.execute({ password });
  await account.openChildMode.execute({ childId: sample.children.lia });

  const status = async () => {
    const session = await account.getCurrentSession.execute();
    return session.success ? session.data : undefined;
  };
  const createFamilyB = () =>
    account.createFamily.execute({
      ...bia,
      displayName: 'Bia',
      familyName: 'Souza',
      acceptedTerms: true,
    });
  const backAsAna = async () => {
    await account.signOut.execute();
    await account.signIn.execute(ana);
  };
  return { ...sample, account, status, createFamilyB, backAsAna };
}

describe('Child mode belongs to the family that turned it on (RN-07)', () => {
  it('is a status of its own, so a guard cannot take it for a guardian', async () => {
    const { status, children, familyId } = await setup();
    expect(await status()).toMatchObject({
      status: 'CHILD_MODE',
      childId: children.lia,
      familyId,
      hasPin: true,
    });
  });

  it('is suspended while signed out or in another family, and comes back', async () => {
    const { account, status, createFamilyB, backAsAna, children } = await setup();
    await account.signOut.execute();
    expect(await status()).toEqual({ status: 'SIGNED_OUT' });

    await createFamilyB();
    expect(await status()).toMatchObject({ status: 'GUARDIAN', hasPin: false });
    await account.signOut.execute();
    await account.signIn.execute(bia);
    expect((await status())?.status).toBe('GUARDIAN');

    await backAsAna();
    expect(await status()).toMatchObject({ status: 'CHILD_MODE', childId: children.lia });
  });

  it('survives a visit by an account without family', async () => {
    const { backend, account, status, backAsAna } = await setup();
    await account.signOut.execute();
    await backend.auth.signUp({ email: 'no-family@exemplo.com', password });
    expect((await status())?.status).toBe('NO_FAMILY');
    await backAsAna();
    expect((await status())?.status).toBe('CHILD_MODE');
  });

  it('survives a password recovery, which stays reachable', async () => {
    const { backend, account, status } = await setup();
    await account.signOut.execute();
    await account.requestPasswordReset.execute({ email: ana.email });
    await account.openRecoverySession.execute({ url: backend.lastRecoveryUrl ?? '' });
    expect((await status())?.status).toBe('PASSWORD_RECOVERY');
    await account.updatePassword.execute({ password: 'another-new-pass' });
    expect((await status())?.status).toBe('CHILD_MODE');
  });

  it('of one family is not erased when another turns its own on and off', async () => {
    const { backend, account, status, createFamilyB, backAsAna, children } = await setup();
    await account.signOut.execute();
    const family = await createFamilyB();
    const familyB = family.success ? family.data.familyId : '';
    const noPin = { ...backend.children.get(children.lia)!, id: 'child-b', familyId: familyB };
    backend.children.set(noPin.id, noPin);

    await account.setGuardianPin.execute({ pin: '4321' });
    await account.openChildMode.execute({ childId: 'child-b' });
    expect(await status()).toMatchObject({ status: 'CHILD_MODE', childId: 'child-b' });
    await account.exitChildMode.execute({ pin: '4321' });
    expect((await status())?.status).toBe('GUARDIAN');

    await backAsAna();
    expect(await status()).toMatchObject({ status: 'CHILD_MODE', childId: children.lia });
  });

  it('does not hold a recovery of another family, and survives it', async () => {
    const { backend, account, status, createFamilyB, backAsAna, children } = await setup();
    await account.signOut.execute();
    await createFamilyB();
    await account.signOut.execute();

    await account.requestPasswordReset.execute({ email: bia.email });
    await account.openRecoverySession.execute({ url: backend.lastRecoveryUrl ?? '' });
    expect((await status())?.status).toBe('PASSWORD_RECOVERY');
    await account.updatePassword.execute({ password: 'another-new-pass' });
    expect((await status())?.status).toBe('GUARDIAN');

    await backAsAna();
    expect(await status()).toMatchObject({ status: 'CHILD_MODE', childId: children.lia });
  });

  it('ends with the PIN', async () => {
    const { account, status } = await setup();
    await account.exitChildMode.execute({ pin: '1234' });
    expect((await status())?.status).toBe('GUARDIAN');
  });

  it('ends with the deletion of its family', async () => {
    const { backend, account } = await setup();
    await account.exitChildMode.execute({ pin: '9999' });
    await account.deleteFamily.execute({ pin: '1234', confirmation: true });
    expect(await backend.activeChild.all()).toEqual({});
  });

  it('does not block another family when its own was deleted elsewhere', async () => {
    const { backend, status, account, createFamilyB } = await setup();
    await account.signOut.execute();
    await backend.activeChild.set('family-deleted-elsewhere', 'child');
    await createFamilyB();
    expect((await status())?.status).toBe('GUARDIAN');
  });
});

describe('Pairing on a device left in child mode', () => {
  it('works, and keeps the marker', async () => {
    const { backend, account, status, children, familyId } = await setup();
    const code = await account.createPairingCode.execute({ childId: children.lia });
    await account.signOut.execute();

    const paired = await account.pairDevice.execute({ code: code.success ? code.data.code : '' });

    expect(paired.success).toBe(true);
    expect((await status())?.status).toBe('CHILD_DEVICE');
    expect(await backend.activeChild.all()).toEqual({ [familyId]: children.lia });
  });
});

describe('OpenChildMode without a PIN', () => {
  it('refuses, since nobody could leave it', async () => {
    const { backend, account, createFamilyB, children } = await setup();
    await account.signOut.execute();
    const family = await createFamilyB();
    const child = backend.children.get(children.lia)!;
    const familyB = family.success ? family.data.familyId : '';
    backend.children.set('child-b', { ...child, id: 'child-b', familyId: familyB });

    expect(await account.openChildMode.execute({ childId: 'child-b' })).toMatchObject({
      success: false,
      error: { code: 'PIN_NOT_SET' },
    });
  });
});

describe('Child mode that cannot be read', () => {
  it('is never reported as a guardian session', async () => {
    const { backend, account } = await setup();
    vi.spyOn(backend.activeChild, 'all').mockRejectedValue(new Error('storage unavailable'));
    expect(await account.getCurrentSession.execute()).toMatchObject({
      success: false,
      error: { code: 'STORAGE_ERROR' },
    });
  });

  it('is not asked for when the family cannot be determined', async () => {
    const { backend, account } = await setup();
    vi.spyOn(backend.families, 'currentGuardian').mockResolvedValue({
      success: false,
      error: appError('NETWORK_ERROR', 'offline'),
    });
    expect(await account.getCurrentSession.execute()).toMatchObject({
      success: false,
      error: { code: 'NETWORK_ERROR' },
    });
  });
});
