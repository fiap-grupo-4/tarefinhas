// @vitest-environment jsdom
import { t } from '@app/i18n';
import { act, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { queryKeys } from '@/shared';
import { cached, expectNoAxeViolations, guardianBackend, renderApp } from '@/testing/render';
import { AcceptInviteScreen, ApprovalHistoryScreen, FamilyScreen } from '.';

const field = (label: string) => screen.getByLabelText(new RegExp(`^${label}`));
const findField = (label: string) => screen.findByLabelText(new RegExp(`^${label}`));
const button = (name: string) => screen.getByRole('button', { name });

async function inviteFrom(backend: ReturnType<typeof guardianBackend>['backend']) {
  const invite = await backend.account.createInvite('bruno@demo.dev');
  if (!invite.success) throw new Error('invite not created');
  backend.currentUserId = undefined;
  return { id: invite.data.id, token: invite.data.url.split('/convite/')[1] as string };
}

describe('family', () => {
  it('lists guardians, creates an invite with its link and cancels it', async () => {
    const view = renderApp(<FamilyScreen />, { path: '/familia' });
    expect(await screen.findByText('Ana')).toBeTruthy();
    expect(await screen.findByText(t('parents.family.noInvites'))).toBeTruthy();

    await view.user.type(field(t('parents.family.inviteEmail')), 'torto');
    await view.user.click(button(t('parents.family.createInvite')));
    expect(await screen.findByText(t('errors.INVALID_EMAIL'))).toBeTruthy();

    await view.user.clear(field(t('parents.family.inviteEmail')));
    await view.user.type(field(t('parents.family.inviteEmail')), 'bruno@demo.dev{Enter}');
    const link = (await findField(t('parents.family.linkLabel'))) as HTMLInputElement;
    expect(link.value).toMatch(/\/convite\/token-/);
    await expectNoAxeViolations(view.container);

    await view.user.click(
      await screen.findByRole('button', {
        name: t('parents.family.cancelName', { email: 'bruno@demo.dev' }),
      }),
    );
    const dialog = screen.getByRole('dialog');
    await view.user.click(
      within(dialog).getByRole('button', { name: t('parents.family.cancelInvite') }),
    );
    expect(await screen.findByText(t('parents.family.statusCANCELLED'))).toBeTruthy();
  });
});

describe('cancelling an invite', () => {
  it('keeps the confirm button focusable while cancelling', async () => {
    const { backend } = guardianBackend();
    await backend.account.createInvite('bruno@demo.dev');
    const cancelInvite = vi.fn(() => new Promise<never>(() => {}));
    backend.account.cancelInvite = cancelInvite;
    const view = renderApp(<FamilyScreen />, { backend, path: '/familia' });
    await view.user.click(
      await screen.findByRole('button', {
        name: t('parents.family.cancelName', { email: 'bruno@demo.dev' }),
      }),
    );
    const confirm = within(screen.getByRole('dialog')).getByRole('button', {
      name: t('parents.family.cancelInvite'),
    }) as HTMLButtonElement;
    await view.user.dblClick(confirm);
    expect(confirm.disabled).toBe(false);
    expect(cancelInvite).toHaveBeenCalledOnce();
    await waitFor(() => expect(confirm.getAttribute('aria-busy')).toBe('true'));
  });

  it('announces inside the dialog that it did not work', async () => {
    const { backend } = guardianBackend();
    await backend.account.createInvite('bruno@demo.dev');
    backend.account.cancelInvite = async () => ({
      success: false,
      error: { code: 'NETWORK_ERROR', message: 'x' },
    });
    const view = renderApp(<FamilyScreen />, { backend, path: '/familia' });
    await view.user.click(
      await screen.findByRole('button', {
        name: t('parents.family.cancelName', { email: 'bruno@demo.dev' }),
      }),
    );
    const dialog = screen.getByRole('dialog');
    await view.user.click(
      within(dialog).getByRole('button', { name: t('parents.family.cancelInvite') }),
    );
    expect((await within(dialog).findByRole('alert')).textContent).toContain(
      t('errors.NETWORK_ERROR'),
    );
  });
});

describe('accept invite', () => {
  async function createAccount(view: ReturnType<typeof renderApp>) {
    await view.user.type(await findField(t('parents.auth.name')), 'Bruno');
    await view.user.type(field(t('parents.auth.email')), 'bruno@demo.dev');
    await view.user.type(field(t('parents.auth.password')), 'senha-muito-boa');
    await view.user.click(field(t('parents.auth.consent')));
    await view.user.click(button(t('parents.family.createAndJoin')));
  }

  it('lets a new account join the family', async () => {
    const { backend } = guardianBackend();
    const { token } = await inviteFrom(backend);
    const view = renderApp(<AcceptInviteScreen token={token} />, {
      backend,
      path: `/convite/${token}`,
    });
    expect(
      (
        await screen.findByRole('link', { name: t('parents.family.haveAccountSignIn') })
      ).getAttribute('href'),
    ).toBe(`/entrar?next=%2Fconvite%2F${token}`);
    await expectNoAxeViolations(view.container);

    await createAccount(view);
    await waitFor(() => expect(view.router.path).toBe('/painel'));
    expect(backend.guardians.map((guardian) => guardian.displayName)).toEqual(['Ana', 'Bruno']);
  });

  it('keeps what was typed when the e-mail already has an account', async () => {
    const { backend } = guardianBackend();
    const { token } = await inviteFrom(backend);
    await backend.auth.signUp({ email: 'bruno@demo.dev', password: 'outra-senha-boa' });
    backend.currentUserId = undefined;
    // A server that takes a moment, as a real one does.
    const signUp = backend.auth.signUp;
    backend.auth.signUp = async (credentials) => {
      await new Promise((resolve) => setTimeout(resolve, 100));
      return signUp(credentials);
    };
    const view = renderApp(<AcceptInviteScreen token={token} />, { backend });
    await createAccount(view);
    expect(await screen.findByText(t('parents.auth.emailUsed'))).toBeTruthy();
    expect((field(t('parents.auth.name')) as HTMLInputElement).value).toBe('Bruno');
    expect(screen.getByRole('link', { name: t('parents.auth.signIn') }).getAttribute('href')).toBe(
      `/entrar?next=%2Fconvite%2F${token}`,
    );
  });

  it('lets an existing account without a family join', async () => {
    const { backend } = guardianBackend();
    const { token } = await inviteFrom(backend);
    await backend.auth.signUp({ email: 'bruno@demo.dev', password: 'senha-muito-boa' });
    const view = renderApp(<AcceptInviteScreen token={token} />, { backend });
    await view.user.type(await findField(t('parents.auth.name')), 'Bruno');
    await view.user.click(field(t('parents.auth.consent')));
    await view.user.click(button(t('parents.family.join')));
    await waitFor(() => expect(view.router.path).toBe('/painel'));
  });

  it('requires the consent of an existing account too', async () => {
    const { backend } = guardianBackend();
    const { token } = await inviteFrom(backend);
    await backend.auth.signUp({ email: 'bruno@demo.dev', password: 'senha-muito-boa' });
    const accept = vi.spyOn(backend.account, 'acceptInvite');
    const view = renderApp(<AcceptInviteScreen token={token} />, { backend });
    await view.user.type(await findField(t('parents.auth.name')), 'Bruno{Enter}');
    expect(await screen.findByText(t('parents.auth.consentMissing'))).toBeTruthy();
    expect(accept).not.toHaveBeenCalled();
    await expectNoAxeViolations(view.container);
  });

  it('keeps the invite when the guest switches accounts', async () => {
    const view = renderApp(<AcceptInviteScreen token="abc" />, { path: '/convite/abc' });
    await view.user.click(
      await screen.findByRole('button', { name: t('parents.auth.useOtherAccount') }),
    );
    await waitFor(() => expect(view.router.path).toBe('/entrar?next=%2Fconvite%2Fabc'));
  });

  it.each(['INVITE_ALREADY_USED', 'INVITE_EXPIRED', 'INVITE_CANCELLED'] as const)(
    'refuses an invite with %s',
    async (code) => {
      const { backend } = guardianBackend();
      const { token } = await inviteFrom(backend);
      backend.account.acceptInvite = async () => ({
        success: false,
        error: { code, message: 'x' },
      });
      const view = renderApp(<AcceptInviteScreen token={token} />, { backend });
      await createAccount(view);
      expect(await screen.findByText(t(`errors.${code}`))).toBeTruthy();
      expect(view.router.path).toBe('/');
    },
  );

  it('says when the invite does not exist', async () => {
    const { backend } = guardianBackend();
    backend.currentUserId = undefined;
    const view = renderApp(<AcceptInviteScreen token="nope" />, { backend });
    await createAccount(view);
    expect(await screen.findByText(t('parents.family.notFound'))).toBeTruthy();
  });

  it('reads a malformed link as one that does not exist', async () => {
    const { backend } = guardianBackend();
    backend.currentUserId = undefined;
    backend.account.acceptInvite = async () => ({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: 'x' },
    });
    const view = renderApp(<AcceptInviteScreen token="cut-short" />, { backend });
    await createAccount(view);
    expect(await screen.findByText(t('parents.family.notFound'))).toBeTruthy();
  });

  it('refuses a name the server would refuse, before creating the account', async () => {
    const { backend } = guardianBackend();
    const { token } = await inviteFrom(backend);
    const signUp = vi.spyOn(backend.auth, 'signUp');
    const view = renderApp(<AcceptInviteScreen token={token} />, { backend });
    await view.user.type(await findField(t('parents.auth.name')), 'B'.repeat(61));
    await view.user.click(button(t('parents.family.createAndJoin')));
    expect(await screen.findByText(t('parents.auth.nameTooLong'))).toBeTruthy();
    expect(signUp).not.toHaveBeenCalled();
  });

  it('does not accept with an account that already has a family', async () => {
    const accept = vi.fn();
    const { backend } = guardianBackend();
    backend.account.acceptInvite = accept;
    renderApp(<AcceptInviteScreen token="abc" />, { backend });
    expect(await screen.findByText(t('parents.family.alreadyInFamily'))).toBeTruthy();
    expect(accept).not.toHaveBeenCalled();
  });
});

describe('approval history', () => {
  it('shows who approved and who returned', async () => {
    const { backend } = guardianBackend();
    backend.confirmations.history = async () => ({
      success: true,
      data: [
        {
          occurrenceId: 'o1',
          childId: 'c1',
          childNickname: 'Lia',
          title: 'Arrumar o quarto',
          guardianName: 'Ana',
          decision: 'APPROVE',
          message: null,
          createdAt: '2026-12-20T18:00:00.000Z',
        },
        {
          occurrenceId: 'o2',
          childId: 'c1',
          childNickname: 'Lia',
          title: 'Lição de casa',
          guardianName: null,
          decision: 'RETURN',
          message: 'Faltou uma folha',
          createdAt: '2026-12-20T19:00:00.000Z',
        },
      ],
    });
    const view = renderApp(<ApprovalHistoryScreen />, { backend });
    expect(
      await screen.findByText(t('parents.history.approved', { name: 'Ana' }), { exact: false }),
    ).toBeTruthy();
    expect(
      screen.getByText(t('parents.history.returned', { name: t('parents.history.someone') }), {
        exact: false,
      }),
    ).toBeTruthy();
    expect(
      screen.getByText(t('parents.history.message', { message: 'Faltou uma folha' })),
    ).toBeTruthy();
    await expectNoAxeViolations(view.container);
  });

  it('shows the empty state', async () => {
    renderApp(<ApprovalHistoryScreen />);
    expect(await screen.findByText(t('parents.history.empty'))).toBeTruthy();
  });
});

describe('a failed session check while accepting an invite', () => {
  it('keeps what the guest typed, out of reach', async () => {
    const { backend } = guardianBackend();
    const { token } = await inviteFrom(backend);
    const view = renderApp(<AcceptInviteScreen token={token} />, { backend });
    const name = (await findField(t('parents.auth.name'))) as HTMLInputElement;
    await view.user.type(name, 'Bruno');

    backend.auth.currentUser = async () => ({
      success: false,
      error: { code: 'NETWORK_ERROR', message: 'x' },
    });
    await act(() => view.queryClient.invalidateQueries({ queryKey: queryKeys.session }));
    expect(await screen.findByText(t('errors.NETWORK_ERROR'))).toBeTruthy();
    expect(name.isConnected).toBe(true);
    expect(name.closest('[hidden][inert]')).not.toBeNull();
    expect(name.value).toBe('Bruno');
  });

  it('clears the errors of a guest as the fields are filled', async () => {
    const { backend } = guardianBackend();
    const { token } = await inviteFrom(backend);
    await backend.auth.signUp({ email: 'bruno@demo.dev', password: 'senha-muito-boa' });
    const view = renderApp(<AcceptInviteScreen token={token} />, { backend });
    await findField(t('parents.auth.name'));
    await view.user.click(button(t('parents.family.join')));
    await view.user.type(field(t('parents.auth.name')), 'B');
    expect(screen.queryByText(t('parents.auth.nameMissing'))).toBeNull();
    await view.user.click(field(t('parents.auth.consent')));
    expect(screen.queryByText(t('parents.auth.consentMissing'))).toBeNull();
  });

  it('leaves no password in the command cache', async () => {
    const { backend } = guardianBackend();
    const { token } = await inviteFrom(backend);
    const view = renderApp(<AcceptInviteScreen token={token} />, { backend });
    await view.user.type(await findField(t('parents.auth.name')), 'Bruno');
    await view.user.type(field(t('parents.auth.email')), 'bruno@demo.dev');
    await view.user.type(field(t('parents.auth.password')), 'senha-secreta');
    await view.user.click(field(t('parents.auth.consent')));
    await view.user.click(button(t('parents.family.createAndJoin')));
    await waitFor(() => expect(view.router.path).toBe('/painel'));
    expect(cached(view.queryClient)).not.toContain('senha-secreta');
  });
});

describe('an invite e-mail the server refused', () => {
  it('stops being refused as it is corrected', async () => {
    const view = renderApp(<FamilyScreen />, { path: '/familia' });
    await screen.findByText('Ana');
    await view.user.type(field(t('parents.family.inviteEmail')), 'torto');
    await view.user.click(button(t('parents.family.createInvite')));
    expect(await screen.findByText(t('errors.INVALID_EMAIL'))).toBeTruthy();
    await view.user.type(field(t('parents.family.inviteEmail')), '@demo.dev');
    expect(screen.queryByText(t('errors.INVALID_EMAIL'))).toBeNull();
    expect(document.activeElement).toBe(field(t('parents.family.inviteEmail')));
  });
});

describe('the join form of another account', () => {
  it('starts empty', async () => {
    const { backend } = guardianBackend();
    const { token } = await inviteFrom(backend);
    await backend.auth.signUp({ email: 'bruno@demo.dev', password: 'senha-muito-boa' });
    const view = renderApp(<AcceptInviteScreen token={token} />, { backend });
    await view.user.type(await findField(t('parents.auth.name')), 'Bruno');

    backend.users.set('bia-user', { id: 'bia-user', isAnonymous: false });
    backend.currentUserId = 'bia-user';
    await act(() => view.queryClient.invalidateQueries({ queryKey: queryKeys.session }));
    await waitFor(() => expect((field(t('parents.auth.name')) as HTMLInputElement).value).toBe(''));
  });
});

describe('accessible names of the invite list', () => {
  it('contain the visible text and tell apart invites without an e-mail', async () => {
    const { backend } = guardianBackend();
    const pending = (id: string, expiresAt: string) => ({
      id,
      status: 'PENDING' as const,
      expiresAt,
      createdAt: expiresAt,
    });
    backend.account.listInvites = async () => ({
      success: true,
      data: [pending('1', '2030-01-05T12:00:00.000Z'), pending('2', '2030-01-05T15:30:00.000Z')],
    });
    const view = renderApp(<FamilyScreen />, { backend, path: '/familia' });
    await screen.findAllByText(t('parents.family.noEmail'));
    const names = screen
      .getAllByRole('button', { name: new RegExp(t('parents.family.cancelInvite'), 'i') })
      .map((button) => button.getAttribute('aria-label'));
    expect(names).toHaveLength(2);
    expect(new Set(names).size).toBe(2);
    await expectNoAxeViolations(view.container);
  });
});
