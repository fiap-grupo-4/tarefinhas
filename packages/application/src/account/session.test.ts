import { describe, expect, it, vi } from 'vitest';
import { appError } from '../shared';
import { createSampleFamily, createUseCases, InMemoryBackend } from '../testing';

describe('GetCurrentSession', () => {
  it('reports a signed-out visitor', async () => {
    const useCases = createUseCases(new InMemoryBackend());
    expect(await useCases.account.getCurrentSession.execute()).toEqual({
      success: true,
      data: { status: 'SIGNED_OUT' },
    });
  });

  it('reports a signed-in account that has no family yet', async () => {
    const backend = new InMemoryBackend();
    const useCases = createUseCases(backend);
    await backend.auth.signUp({ email: 'new@example.com', password: 'long-password' });
    const session = await useCases.account.getCurrentSession.execute();
    expect(session.success && session.data).toMatchObject({
      status: 'NO_FAMILY',
      user: { email: 'new@example.com' },
    });
  });

  it('describes the signed-in guardian', async () => {
    const { backend, familyId, guardianId } = createSampleFamily();
    const session = await createUseCases(backend).account.getCurrentSession.execute();
    expect(session.success && session.data).toMatchObject({
      status: 'GUARDIAN',
      guardianId,
      familyId,
      displayName: 'Ana',
      user: { email: 'ana@exemplo.com' },
    });
  });

  it('does not mistake a failed lookup for an account without family', async () => {
    const { backend } = createSampleFamily();
    vi.spyOn(backend.families, 'currentGuardian').mockResolvedValue({
      success: false,
      error: appError('REMOTE_ERROR', 'offline'),
    });
    const session = await createUseCases(backend).account.getCurrentSession.execute();
    expect(session).toMatchObject({ success: false, error: { code: 'REMOTE_ERROR' } });
  });
});

describe('Password recovery', () => {
  it('changes the password of the signed-in account', async () => {
    const { backend } = createSampleFamily();
    const useCases = createUseCases(backend);
    const updated = await useCases.account.updatePassword.execute({ password: 'brand-new-pass' });
    expect(updated.success).toBe(true);
    await backend.auth.signOut();
    const signedIn = await useCases.account.signIn.execute({
      email: 'ana@exemplo.com',
      password: 'brand-new-pass',
    });
    expect(signedIn.success).toBe(true);
  });

  it('rejects weak passwords and signed-out callers', async () => {
    const { backend } = createSampleFamily();
    const useCases = createUseCases(backend);
    expect(await useCases.account.updatePassword.execute({ password: 'short' })).toMatchObject({
      success: false,
      error: { code: 'WEAK_PASSWORD' },
    });
    await backend.auth.signOut();
    expect(
      await useCases.account.updatePassword.execute({ password: 'long-enough-pass' }),
    ).toMatchObject({ success: false, error: { code: 'UNAUTHORIZED' } });
  });

  it('forwards the redirect URL of the recovery link', async () => {
    const { backend } = createSampleFamily();
    const request = vi.spyOn(backend.auth, 'requestPasswordReset');
    const useCases = createUseCases(backend);
    const redirectTo = 'https://app.example.com/reset-password';
    await useCases.account.requestPasswordReset.execute({ email: 'ana@exemplo.com', redirectTo });
    await useCases.account.requestPasswordReset.execute({ email: 'ana@exemplo.com' });
    expect(request.mock.calls).toEqual([
      ['ana@exemplo.com', redirectTo],
      ['ana@exemplo.com', undefined],
    ]);
  });

  it('rejects redirect URLs that are not absolute or carry script', async () => {
    const useCases = createUseCases(createSampleFamily().backend);
    for (const redirectTo of ['/reset', 'javascript:alert(1)', 'data:text/html,x', '']) {
      expect(
        await useCases.account.requestPasswordReset.execute({
          email: 'ana@exemplo.com',
          redirectTo,
        }),
      ).toMatchObject({ success: false, error: { code: 'INVALID_REDIRECT_URL' } });
    }
  });
});

describe('OpenRecoverySession', () => {
  const redirectTo = 'http://localhost:3000/reset-password';

  async function setup() {
    const { backend } = createSampleFamily();
    const useCases = createUseCases(backend);
    await backend.auth.signOut();
    await useCases.account.requestPasswordReset.execute({ email: 'ana@exemplo.com', redirectTo });
    return { backend, useCases, url: backend.lastRecoveryUrl ?? '' };
  }

  it('signs in from the link, so the password can be changed', async () => {
    const { useCases, url } = await setup();
    expect(url.startsWith(redirectTo)).toBe(true);
    const session = await useCases.account.openRecoverySession.execute({ url });
    expect(session.success && session.data.email).toBe('ana@exemplo.com');
    const updated = await useCases.account.updatePassword.execute({ password: 'brand-new-pass' });
    expect(updated.success).toBe(true);
  });

  it('is reported as a recovery session until the password changes', async () => {
    const { useCases, url } = await setup();
    await useCases.account.openRecoverySession.execute({ url });
    const during = await useCases.account.getCurrentSession.execute();
    expect(during.success && during.data.status).toBe('PASSWORD_RECOVERY');
    await useCases.account.updatePassword.execute({ password: 'brand-new-pass' });
    const after = await useCases.account.getCurrentSession.execute();
    expect(after.success && after.data.status).toBe('GUARDIAN');
  });

  it('keeps child mode, so leaving it still asks for the PIN (RN-07)', async () => {
    const { backend, useCases, url } = await setup();
    await backend.activeChild.set('child-1');
    await useCases.account.openRecoverySession.execute({ url });
    const during = await useCases.account.getCurrentSession.execute();
    expect(during.success && during.data.status).toBe('PASSWORD_RECOVERY');
    await useCases.account.updatePassword.execute({ password: 'brand-new-pass' });
    expect(await backend.activeChild.get()).toBe('child-1');
  });

  it('refuses what this device did not ask for and what is not a recovery link', async () => {
    const { useCases, url } = await setup();
    await useCases.account.openRecoverySession.execute({ url });
    for (const [link, code] of [
      // A used code, or someone else's: there is no verifier for it here.
      [url, 'RECOVERY_LINK_OTHER_DEVICE'],
      [`${redirectTo}?code=forged`, 'RECOVERY_LINK_OTHER_DEVICE'],
      [`${redirectTo}#access_token=a&refresh_token=b&type=recovery`, 'RECOVERY_LINK_INVALID'],
      [redirectTo, 'RECOVERY_LINK_INVALID'],
      [`${redirectTo}#error=access_denied&error_code=otp_expired`, 'RECOVERY_LINK_EXPIRED'],
    ] as const) {
      expect(await useCases.account.openRecoverySession.execute({ url: link })).toMatchObject({
        success: false,
        error: { code },
      });
    }
  });
});

describe('A paired child device', () => {
  it('is told apart from an anonymous session without family', async () => {
    const { backend, children } = createSampleFamily();
    const useCases = createUseCases(backend);
    const code = await useCases.account.createPairingCode.execute({ childId: children.lia });
    await backend.auth.signOut();
    await backend.auth.signInAnonymously();
    const unpaired = await useCases.account.getCurrentSession.execute();
    expect(unpaired.success && unpaired.data.status).toBe('NO_FAMILY');

    await useCases.account.pairDevice.execute({ code: code.success ? code.data.code : '' });

    const paired = await useCases.account.getCurrentSession.execute();
    expect(paired.success && paired.data).toMatchObject({
      status: 'CHILD_DEVICE',
      childId: children.lia,
    });
  });
});

describe('Child mode left on the device', () => {
  const credentials = { email: 'ana@exemplo.com', password: 'brand-new-pass' };

  async function setup() {
    const sample = createSampleFamily();
    const useCases = createUseCases(sample.backend);
    await useCases.account.updatePassword.execute({ password: credentials.password });
    return { ...sample, useCases };
  }

  it('survives a sign-in while it points at a child of the family (RN-07)', async () => {
    const { backend, children, useCases } = await setup();
    await backend.activeChild.set(children.lia);
    await useCases.account.signIn.execute(credentials);
    expect(await backend.activeChild.get()).toBe(children.lia);
  });

  it('is cleared on sign-in when the child is not in the family', async () => {
    const { backend, useCases } = await setup();
    await backend.activeChild.set('child-of-a-deleted-family');
    await useCases.account.signIn.execute(credentials);
    expect(await backend.activeChild.get()).toBeUndefined();
  });

  it('is cleared when the family is deleted, even if signing out fails', async () => {
    const { backend, children, useCases } = await setup();
    await backend.activeChild.set(children.lia);
    const signOut = vi
      .spyOn(backend.auth, 'signOut')
      .mockResolvedValue({ success: false, error: appError('NETWORK_ERROR', 'offline') });

    const deleted = await useCases.account.deleteFamily.execute({
      pin: '1234',
      confirmation: true,
    });

    expect(deleted.success).toBe(true);
    expect(signOut).toHaveBeenCalledWith({ localOnly: true });
    expect(await backend.activeChild.get()).toBeUndefined();
  });
});

describe('Signing out that fails', () => {
  const offline = async () => ({
    success: false as const,
    error: appError('NETWORK_ERROR', 'offline'),
  });

  it('keeps child mode', async () => {
    const { backend, children } = createSampleFamily();
    const useCases = createUseCases(backend);
    await backend.activeChild.set(children.lia);
    vi.spyOn(backend.auth, 'signOut').mockImplementation(offline);
    const result = await useCases.account.signOut.execute();
    expect(result.success).toBe(false);
    expect(await backend.activeChild.get()).toBe(children.lia);
  });

  it('keeps a recovery session as one', async () => {
    const { backend } = createSampleFamily();
    const useCases = createUseCases(backend);
    await useCases.account.requestPasswordReset.execute({ email: 'ana@exemplo.com' });
    await useCases.account.openRecoverySession.execute({ url: backend.lastRecoveryUrl ?? '' });
    vi.spyOn(backend.auth, 'signOut').mockImplementation(offline);
    await useCases.account.signOut.execute();
    const session = await useCases.account.getCurrentSession.execute();
    expect(session.success && session.data.status).toBe('PASSWORD_RECOVERY');
  });
});

describe('Creating a family on a device left in child mode', () => {
  it('clears a child that is not in the new family', async () => {
    const backend = new InMemoryBackend();
    await backend.activeChild.set('child-of-another-family');
    const created = await createUseCases(backend).account.createFamily.execute({
      email: 'new@example.com',
      password: 'long-password',
      displayName: 'Bia',
      familyName: 'Souza',
      acceptedTerms: true,
    });
    expect(created.success).toBe(true);
    expect(await backend.activeChild.get()).toBeUndefined();
  });
});

describe('Device storage that fails', () => {
  const broken = async (): Promise<never> => {
    throw new Error('storage unavailable');
  };
  const credentials = { email: 'ana@exemplo.com', password: 'brand-new-pass' };
  const failed = { success: false, error: { code: 'STORAGE_ERROR' } };

  function setup() {
    const sample = createSampleFamily();
    return { ...sample, useCases: createUseCases(sample.backend) };
  }

  async function recoveryUrl({ backend, useCases }: ReturnType<typeof setup>) {
    await backend.auth.signOut();
    await useCases.account.requestPasswordReset.execute({ email: credentials.email });
    return backend.lastRecoveryUrl ?? '';
  }

  it('does not undo a sign-in, a new password or a sign-out', async () => {
    const { backend, useCases } = setup();
    vi.spyOn(backend.recovery, 'set').mockImplementation(broken);
    vi.spyOn(backend.activeChild, 'get').mockImplementation(broken);
    expect(
      await useCases.account.updatePassword.execute({ password: credentials.password }),
    ).toMatchObject({ success: true });
    expect(await useCases.account.signIn.execute(credentials)).toMatchObject({ success: true });
    expect(await useCases.account.signOut.execute()).toMatchObject({ success: true });
  });

  it('leaves no unmarked session when a recovery cannot be recorded', async () => {
    const context = setup();
    const url = await recoveryUrl(context);
    vi.spyOn(context.backend.recovery, 'set').mockImplementation(broken);
    expect(await context.useCases.account.openRecoverySession.execute({ url })).toMatchObject(
      failed,
    );
    const session = await context.useCases.account.getCurrentSession.execute();
    expect(session.success && session.data.status).toBe('SIGNED_OUT');
  });

  it('does not report a guardian when the recovery mark cannot be read', async () => {
    const { backend, useCases } = setup();
    vi.spyOn(backend.recovery, 'get').mockImplementation(broken);
    expect(await useCases.account.getCurrentSession.execute()).toMatchObject(failed);
  });

  it('reports that child mode did not change', async () => {
    const { backend, children, useCases } = setup();
    vi.spyOn(backend.activeChild, 'set').mockImplementation(broken);
    expect(await useCases.account.openChildMode.execute({ childId: children.lia })).toMatchObject(
      failed,
    );
    expect(await useCases.account.exitChildMode.execute({ pin: '1234' })).toMatchObject(failed);
  });

  it('does not undo a family deletion', async () => {
    const { backend, useCases } = setup();
    vi.spyOn(backend.activeChild, 'set').mockImplementation(broken);
    vi.spyOn(backend.recovery, 'set').mockImplementation(broken);
    expect(
      await useCases.account.deleteFamily.execute({ pin: '1234', confirmation: true }),
    ).toMatchObject({ success: true });
  });
});
