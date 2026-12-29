import { describe, expect, it, vi } from 'vitest';
import { appError } from '../shared';
import { fail } from '@app/domain';
import { InMemoryBackend, createUseCases, createSampleFamily } from '../testing';

const clock = { now: () => new Date('2030-01-05T09:00:00') };

const credentials = {
  email: 'ana@exemplo.com',
  password: 'senha-segura',
  displayName: 'Ana',
  familyName: 'Família Silva',
  acceptedTerms: true,
};

describe('CreateFamily', () => {
  it('creates the account, user and family', async () => {
    const backend = new InMemoryBackend({ clock });
    const useCases = createUseCases(backend);
    const result = await useCases.account.createFamily.execute(credentials);
    expect(result.success && result.data.familyId).toBe(backend.familyId);
    expect(result.success && result.data.user.email).toBe(credentials.email);
  });

  it('requires consent, valid credentials and names', async () => {
    const backend = new InMemoryBackend({ clock });
    const useCases = createUseCases(backend);
    const noConsent = await useCases.account.createFamily.execute({
      ...credentials,
      acceptedTerms: false,
    });
    expect(noConsent.success ? undefined : noConsent.error.code).toBe('TERMS_REQUIRED');
    const weak = await useCases.account.createFamily.execute({ ...credentials, password: '123' });
    expect(weak.success ? undefined : weak.error.code).toBe('WEAK_PASSWORD');
    const invalidEmail = await useCases.account.createFamily.execute({
      ...credentials,
      email: 'ana',
    });
    expect(invalidEmail.success ? undefined : invalidEmail.error.code).toBe('INVALID_EMAIL');
    const noName = await useCases.account.createFamily.execute({
      ...credentials,
      displayName: ' ',
    });
    expect(noName.success ? undefined : noName.error.code).toBe('INVALID_FAMILY');
  });

  it('rejects a duplicated email', async () => {
    const backend = new InMemoryBackend({ clock });
    const useCases = createUseCases(backend);
    await useCases.account.createFamily.execute(credentials);
    const again = await useCases.account.createFamily.execute(credentials);
    expect(again.success ? undefined : again.error.code).toBe('EMAIL_ALREADY_REGISTERED');
  });
});

describe('SignIn, SignOut and password reset', () => {
  it('rejects wrong credentials and signs in with the right ones', async () => {
    const { backend } = createSampleFamily({ clock });
    const useCases = createUseCases(backend);
    const malformed = await useCases.account.signIn.execute({ email: 'x', password: '' });
    expect(malformed.success ? undefined : malformed.error.code).toBe('INVALID_CREDENTIALS');
    const wrong = await useCases.account.signIn.execute({
      email: 'ana@exemplo.com',
      password: 'errada-123',
    });
    expect(wrong.success ? undefined : wrong.error.code).toBe('INVALID_CREDENTIALS');
    const right = await useCases.account.signIn.execute({
      email: 'ana@exemplo.com',
      password: 'senha-segura',
    });
    expect(right.success && right.data.email).toBe('ana@exemplo.com');
  });

  it('validates the email before requesting a reset', async () => {
    const { backend } = createSampleFamily({ clock });
    const useCases = createUseCases(backend);
    const invalid = await useCases.account.requestPasswordReset.execute({ email: 'nope' });
    expect(invalid.success ? undefined : invalid.error.code).toBe('INVALID_EMAIL');
    expect(
      (await useCases.account.requestPasswordReset.execute({ email: 'a@b.com' })).success,
    ).toBe(true);
  });
});

describe('Child mode', () => {
  it('opens only for existing children and exits only with the right PIN', async () => {
    const { backend, children } = createSampleFamily({ clock });
    const useCases = createUseCases(backend);
    const missing = await useCases.account.openChildMode.execute({ childId: 'missing' });
    expect(missing.success ? undefined : missing.error.code).toBe('NOT_FOUND');
    await useCases.account.openChildMode.execute({ childId: children.lia });
    expect(backend.activeChildId).toBe(children.lia);

    const wrongPin = await useCases.account.exitChildMode.execute({ pin: '9999' });
    expect(wrongPin.success ? undefined : wrongPin.error.code).toBe('INVALID_PIN');
    expect(backend.activeChildId).toBe(children.lia);

    const malformed = await useCases.account.exitChildMode.execute({ pin: '12' });
    expect(malformed.success ? undefined : malformed.error.code).toBe('INVALID_PIN');

    expect((await useCases.account.exitChildMode.execute({ pin: '1234' })).success).toBe(true);
    expect(backend.activeChildId).toBeUndefined();
  });
});

describe('Pairing', () => {
  it('rejects malformed codes and redeems a valid one with an anonymous session', async () => {
    const { backend, children } = createSampleFamily({ clock });
    const useCases = createUseCases(backend);
    const malformed = await useCases.account.pairDevice.execute({ code: '12' });
    expect(malformed.success ? undefined : malformed.error.code).toBe('PAIRING_CODE_INVALID');

    backend.currentUserId = undefined;
    const created = await useCases.account.createPairingCode.execute({ childId: children.lia });
    const code = created.success ? created.data.code : '';
    const paired = await useCases.account.pairDevice.execute({ code });
    expect(paired.success && paired.data.childId).toBe(children.lia);
    expect(paired.success && paired.data.nickname).toBe('Lia');
    expect(await backend.auth.currentUser()).toMatchObject({ data: { isAnonymous: true } });
  });

  it('rejects expired codes and revokes devices', async () => {
    const { backend, children } = createSampleFamily({ clock });
    const useCases = createUseCases(backend);
    const created = await useCases.account.createPairingCode.execute({ childId: children.lia });
    const code = created.success ? created.data.code : '';
    const pairing = backend.pairingCodes.get(code);
    if (pairing) pairing.expiresAt = new Date('2000-01-01');
    const expired = await useCases.account.pairDevice.execute({ code });
    expect(expired.success ? undefined : expired.error.code).toBe('PAIRING_CODE_EXPIRED');

    backend.devices.set('device-1', children.lia);
    expect((await useCases.account.revokeDevice.execute({ deviceId: 'device-1' })).success).toBe(
      true,
    );
    const missing = await useCases.account.revokeDevice.execute({ deviceId: 'device-1' });
    expect(missing.success ? undefined : missing.error.code).toBe('NOT_FOUND');
  });
});

describe('Invites', () => {
  it('creates, accepts, lists and cancels invites', async () => {
    const { backend } = createSampleFamily({ clock });
    const useCases = createUseCases(backend);
    const invalid = await useCases.account.inviteGuardian.execute({ email: 'not-an-email' });
    expect(invalid.success ? undefined : invalid.error.code).toBe('INVALID_EMAIL');

    const invite = await useCases.account.inviteGuardian.execute({ email: 'bia@exemplo.com' });
    expect(invite.success).toBe(true);
    const id = invite.success ? invite.data.id : '';
    const token = [...backend.invites.values()].find((entry) => entry.id === id)?.token as string;

    const accepted = await useCases.account.acceptInvite.execute({ token, displayName: 'Bia' });
    expect(accepted.success).toBe(true);
    expect(backend.guardians.some((guardian) => guardian.displayName === 'Bia')).toBe(true);
    const reused = await useCases.account.acceptInvite.execute({ token, displayName: 'Bia' });
    expect(reused.success ? undefined : reused.error.code).toBe('INVITE_ALREADY_USED');

    const second = await useCases.account.inviteGuardian.execute({});
    const secondId = second.success ? second.data.id : '';
    expect((await useCases.account.cancelInvite.execute({ inviteId: secondId })).success).toBe(
      true,
    );
    const list = await useCases.account.listInvites.execute();
    expect(list.success && list.data.find((entry) => entry.id === secondId)?.status).toBe(
      'CANCELLED',
    );
  });

  it('requires a display name to accept', async () => {
    const { backend } = createSampleFamily({ clock });
    const useCases = createUseCases(backend);
    const result = await useCases.account.acceptInvite.execute({ token: 'x', displayName: ' ' });
    expect(result.success ? undefined : result.error.code).toBe('INVALID_GUARDIAN');
  });
});

describe('SignOutOnThisDevice', () => {
  it('signs out only this device and clears what it kept', async () => {
    const { backend } = createSampleFamily({ clock });
    backend.cachedPreferences.set('CHILD:child-1', { theme: 'dark' } as never);
    const useCases = createUseCases(backend);
    const signOut = vi.spyOn(backend.auth, 'signOut');
    expect((await useCases.account.signOutOnThisDevice.execute()).success).toBe(true);
    expect(signOut).toHaveBeenCalledWith({ localOnly: true });
    expect(backend.cachedPreferences.size).toBe(0);
  });
});

describe('SignOutOnThisDevice when the server call fails', () => {
  it('is done when the local session is gone, and clears what the device kept', async () => {
    const { backend } = createSampleFamily({ clock });
    backend.cachedPreferences.set('CHILD:child-1', { theme: 'dark' } as never);
    await backend.recovery.set('recovering-user');
    const useCases = createUseCases(backend);
    // auth-js removes the local session first, then the request to the server fails.
    vi.spyOn(backend.auth, 'signOut').mockImplementationOnce(async () => {
      backend.currentUserId = undefined;
      return fail(appError('REMOTE_ERROR', 'Could not reach the server'));
    });
    expect((await useCases.account.signOutOnThisDevice.execute()).success).toBe(true);
    expect(backend.cachedPreferences.size).toBe(0);
    expect(await backend.recovery.get()).toBeUndefined();
  });

  it('keeps the failure when the session is still there, and still clears what the device kept', async () => {
    const { backend } = createSampleFamily({ clock });
    backend.cachedPreferences.set('CHILD:child-1', { theme: 'dark' } as never);
    await backend.recovery.set('recovering-user');
    const useCases = createUseCases(backend);
    vi.spyOn(backend.auth, 'signOut').mockResolvedValueOnce(
      fail(appError('REMOTE_ERROR', 'Could not reach the server')),
    );
    expect((await useCases.account.signOutOnThisDevice.execute()).success).toBe(false);
    expect(backend.cachedPreferences.size).toBe(0);
    expect(await backend.recovery.get()).toBeUndefined();
  });
});

describe('children preferences kept on this device', () => {
  it('are cleared when the guardian signs out', async () => {
    const { backend } = createSampleFamily({ clock });
    backend.cachedPreferences.set('CHILD:child-1', { theme: 'dark' } as never);
    const useCases = createUseCases(backend);
    expect((await useCases.account.signOut.execute()).success).toBe(true);
    expect(backend.cachedPreferences.size).toBe(0);
  });

  it('are cleared when the family is deleted', async () => {
    const { backend } = createSampleFamily({ clock });
    backend.cachedPreferences.set('CHILD:child-1', { theme: 'dark' } as never);
    const useCases = createUseCases(backend);
    await useCases.account.deleteFamily.execute({ pin: '1234', confirmation: true });
    expect(backend.cachedPreferences.size).toBe(0);
  });
});

describe('DeleteFamily', () => {
  it('requires confirmation and the guardian PIN', async () => {
    const { backend } = createSampleFamily({ clock });
    const useCases = createUseCases(backend);
    const noConfirm = await useCases.account.deleteFamily.execute({
      pin: '1234',
      confirmation: false,
    });
    expect(noConfirm.success ? undefined : noConfirm.error.code).toBe('CONFIRMATION_REQUIRED');
    const wrongPin = await useCases.account.deleteFamily.execute({
      pin: '9999',
      confirmation: true,
    });
    expect(wrongPin.success ? undefined : wrongPin.error.code).toBe('INVALID_PIN');
    expect(
      (await useCases.account.deleteFamily.execute({ pin: '1234', confirmation: true })).success,
    ).toBe(true);
  });
});
