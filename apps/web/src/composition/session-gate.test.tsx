// @vitest-environment jsdom
import { appError } from '@app/application';
import { fail, ok } from '@app/domain';
import { t } from '@app/i18n';
import { onlineManager } from '@tanstack/react-query';
import { act, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  emptyBackend,
  expectNoAxeViolations,
  guardianBackend,
  renderApp,
  signedOutBackend,
} from '@/testing/render';
import { FamilyShell } from './family-shell';
import { SessionGate } from './session-gate';
import { FamilyScreen } from '@/modules/family';
import { queryKeys } from '@/shared';

const secret = 'conteudo-privado';
const gated = (
  <SessionGate>
    <FamilyShell>
      <p>{secret}</p>
    </FamilyShell>
  </SessionGate>
);

describe('family area', () => {
  it('shows nothing private before the session is known, then the screen', async () => {
    const view = renderApp(gated, { path: '/painel' });
    expect(screen.queryByText(secret)).toBeNull();
    expect(await screen.findByText(secret)).toBeTruthy();
    await expectNoAxeViolations(view.container);
  });

  it('sends a visitor without a session to sign in, remembering the page', async () => {
    const { router } = renderApp(gated, { backend: signedOutBackend().backend, path: '/tarefas' });
    await waitFor(() => expect(router.path).toBe('/entrar?next=%2Ftarefas'));
    expect(screen.queryByText(secret)).toBeNull();
  });

  it('offers a retry when the session cannot be told, without signing out', async () => {
    const { backend } = guardianBackend();
    const currentUser = backend.auth.currentUser;
    backend.auth.currentUser = async () => fail(appError('NETWORK_ERROR', 'offline'));
    const view = renderApp(gated, { backend, path: '/painel' });

    expect(await screen.findByText(t('errors.NETWORK_ERROR'))).toBeTruthy();
    expect(view.router.path).toBe('/painel');
    expect(screen.queryByText(secret)).toBeNull();

    backend.auth.currentUser = currentUser;
    await view.user.click(screen.getByRole('button', { name: t('common.actions.tryAgain') }));
    expect(await screen.findByText(secret)).toBeTruthy();
  });

  it('leaves child mode only with the PIN', async () => {
    const { backend, children } = guardianBackend();
    await backend.activeChild.set(backend.familyId, children.lia);
    const view = renderApp(gated, { backend, path: '/painel' });

    const pin = await screen.findByLabelText(new RegExp(t('parents.childMode.pinLabel')));
    expect(screen.queryByText(secret)).toBeNull();
    await expectNoAxeViolations(view.container);

    await view.user.type(pin, '9999{Enter}');
    expect(await screen.findByText(t('parents.childMode.wrongPin'))).toBeTruthy();
    expect(screen.queryByText(secret)).toBeNull();

    await view.user.clear(pin);
    await view.user.type(pin, '1234{Enter}');
    expect(await screen.findByText(secret)).toBeTruthy();
  });

  it('does not offer a child device to create a family', async () => {
    const backend = emptyBackend();
    await backend.auth.signInAnonymously();
    const { router } = renderApp(gated, { backend, path: '/painel' });
    expect(await screen.findByText(t('parents.childDevice.title'))).toBeTruthy();
    expect(router.path).toBe('/painel');
  });

  it('leaves no return path behind after signing out', async () => {
    const view = renderApp(gated, { path: '/tarefas' });
    await screen.findByText(secret);
    // Next navigates later than the session is asked again: the guard is still on screen then.
    const replace = vi.spyOn(view.router, 'replace').mockImplementation(() => {});

    await view.user.click(screen.getByRole('button', { name: t('parents.nav.exit') }));
    await waitFor(() =>
      expect(view.queryClient.getQueryData(['session'])).toEqual({ status: 'SIGNED_OUT' }),
    );
    await waitFor(() => expect(replace.mock.calls.length).toBeGreaterThan(1));
    expect(new Set(replace.mock.calls.flat())).toEqual(new Set(['/entrar']));
    replace.mockRestore();
  });

  it('marks the current page and signs out, forgetting what was on screen', async () => {
    const view = renderApp(gated, { path: '/tarefas' });
    await screen.findByText(secret);
    view.queryClient.setQueryData(queryKeys.tasks, ['task of this family']);
    const current = screen
      .getAllByRole('button', { current: 'page' })
      .map((button) => button.textContent);
    expect(current).toContain(t('parents.nav.tasks'));
    expect(screen.getByRole('link', { name: t('common.a11yNav.skipToContent') })).toBeTruthy();

    await view.user.click(screen.getByRole('button', { name: t('parents.nav.exit') }));
    await waitFor(() => expect(view.router.url.pathname).toBe('/entrar'));
    expect(view.backend.currentUserId).toBeUndefined();
    expect(screen.queryByText(secret)).toBeNull();
    expect(view.queryClient.getQueryData(queryKeys.tasks)).toBeUndefined();
  });

  /** Another guardian takes over this browser (another tab) without passing through sign out. */
  async function switchTo(view: ReturnType<typeof renderApp>, familyId: string) {
    view.backend.users.set('bia-user', { id: 'bia-user', isAnonymous: false });
    view.backend.guardians.push({
      id: view.backend.uuid(),
      displayName: 'Bia',
      userId: 'bia-user',
      familyId,
    });
    view.backend.currentUserId = 'bia-user';
    await act(() => view.queryClient.invalidateQueries({ queryKey: queryKeys.session }));
  }

  const form = (
    <SessionGate>
      <input aria-label={secret} />
    </SessionGate>
  );
  const typed = () => screen.getByLabelText(secret) as HTMLInputElement;

  it('forgets the data and the screen state of the previous account', async () => {
    const view = renderApp(form, { path: '/familia' });
    await view.user.type(await screen.findByLabelText(secret), 'https://convite');
    view.queryClient.setQueryData(queryKeys.tasks, ['task of the first account']);

    await switchTo(view, view.backend.familyId);

    await waitFor(() => expect(typed().value).toBe(''));
    expect(view.queryClient.getQueryData(queryKeys.tasks)).toBeUndefined();
  });

  it('does the same when the account moves to another family', async () => {
    const view = renderApp(form, { path: '/familia' });
    await view.user.type(await screen.findByLabelText(secret), 'https://convite');
    view.queryClient.setQueryData(queryKeys.tasks, ['task of the first family']);

    const guardian = view.backend.guardians[0] as { familyId?: string };
    guardian.familyId = view.backend.uuid();
    view.backend.guardianPin = undefined;
    view.backend.account.setGuardianPin('1234');
    await act(() => view.queryClient.invalidateQueries({ queryKey: queryKeys.session }));

    await waitFor(() => expect(typed().value).toBe(''));
    expect(view.queryClient.getQueryData(queryKeys.tasks)).toBeUndefined();
  });

  it('forgets what a command of the previous account answered', async () => {
    const view = renderApp(
      <SessionGate>
        <FamilyShell>
          <FamilyScreen />
        </FamilyShell>
      </SessionGate>,
      { path: '/familia' },
    );
    await view.user.click(
      await screen.findByRole('button', { name: t('parents.family.createInvite') }),
    );
    await screen.findByLabelText(new RegExp(t('parents.family.linkLabel')));
    const answers = () =>
      view.queryClient
        .getMutationCache()
        .getAll()
        .map((mutation) => JSON.stringify(mutation.state.data ?? ''))
        .join();
    expect(answers()).toContain('/convite/');

    await switchTo(view, view.backend.uuid());
    view.backend.account.setGuardianPin('4321');
    await act(() => view.queryClient.invalidateQueries({ queryKey: queryKeys.session }));

    await waitFor(() => expect(answers()).not.toContain('/convite/'));
    expect(screen.queryByLabelText(new RegExp(t('parents.family.linkLabel')))).toBeNull();
  });

  it('hides the screen, without unmounting it, while a later check fails', async () => {
    const view = renderApp(form, { path: '/familia' });
    const field = (await screen.findByLabelText(secret)) as HTMLInputElement;
    await view.user.type(field, 'half a form');

    const currentUser = view.backend.auth.currentUser;
    view.backend.auth.currentUser = async () => fail(appError('NETWORK_ERROR', 'offline'));
    await act(() => view.queryClient.invalidateQueries({ queryKey: queryKeys.session }));

    expect(await screen.findByText(t('errors.NETWORK_ERROR'))).toBeTruthy();
    expect(field.isConnected).toBe(true);
    expect(field.closest('[hidden][inert]')).not.toBeNull();

    view.backend.auth.currentUser = currentUser;
    await view.user.click(screen.getByRole('button', { name: t('common.actions.tryAgain') }));
    await waitFor(() => expect(field.closest('[hidden]')).toBeNull());
    expect(field.value).toBe('half a form');
  });

  it('moves the focus to the PIN after the server refuses it', async () => {
    const { backend, children } = guardianBackend();
    await backend.activeChild.set(backend.familyId, children.lia);
    const view = renderApp(gated, { backend, path: '/painel' });
    const pin = await screen.findByLabelText(new RegExp(t('parents.childMode.pinLabel')));

    await view.user.type(pin, '9999');
    await view.user.click(screen.getByRole('button', { name: t('parents.childMode.leave') }));

    await screen.findByText(t('parents.childMode.wrongPin'));
    await waitFor(() => expect(document.activeElement).toBe(pin));
  });
});

describe('waiting confirmations in the menu', () => {
  const shell = (
    <SessionGate>
      <FamilyShell>content</FamilyShell>
    </SessionGate>
  );
  const waiting = (count: number) => async () =>
    ok(Array.from({ length: count }, (_, index) => ({ occurrenceId: String(index) })) as never);
  const counted = (count: number) =>
    screen.findAllByRole('button', {
      name: new RegExp(`${count} ${t('parents.nav.waitingBadge')}`),
    });

  it('counts the queue in both navigations and follows it', async () => {
    const { backend } = guardianBackend();
    backend.confirmations.queue = waiting(3);
    const view = renderApp(shell, { backend, path: '/painel' });
    expect(await counted(3)).toHaveLength(2);

    backend.confirmations.queue = waiting(2);
    await act(() => view.queryClient.invalidateQueries({ queryKey: queryKeys.queue }));
    expect(await counted(2)).toHaveLength(2);
  });

  it('stays quiet when the queue cannot be read, and never blocks the screen', async () => {
    const { backend } = guardianBackend();
    const queue = vi.fn(async () => fail(appError('NETWORK_ERROR', 'offline')));
    backend.confirmations.queue = queue;
    renderApp(shell, { backend, path: '/painel' });
    expect(await screen.findByText('content')).toBeTruthy();
    await waitFor(() => expect(queue).toHaveBeenCalled());
    expect(screen.queryByText(t('errors.NETWORK_ERROR'))).toBeNull();
    expect(screen.queryByText(new RegExp(t('parents.nav.waitingBadge')))).toBeNull();
  });
});

describe('a session check that cannot answer', () => {
  afterEach(() => {
    onlineManager.setOnline(true);
    vi.useRealTimers();
  });

  const form = (
    <SessionGate>
      <input aria-label={secret} />
    </SessionGate>
  );

  async function typedIn() {
    const view = renderApp(form, { path: '/familia' });
    const field = (await screen.findByLabelText(secret)) as HTMLInputElement;
    await view.user.type(field, 'half a form');
    return { view, field };
  }

  it('is not paused while offline: the screen is put out of reach', async () => {
    const { view, field } = await typedIn();
    onlineManager.setOnline(false);
    view.backend.auth.currentUser = async () => fail(appError('NETWORK_ERROR', 'offline'));
    act(() => void view.queryClient.invalidateQueries({ queryKey: queryKeys.session }));
    expect(await screen.findByText(t('errors.NETWORK_ERROR'))).toBeTruthy();
    expect(field.closest('[hidden][inert]')).not.toBeNull();
    expect(field.value).toBe('half a form');
  });

  it('gives up after a while', async () => {
    const { view, field } = await typedIn();
    vi.useFakeTimers({ shouldAdvanceTime: true });
    view.backend.auth.currentUser = () => new Promise<never>(() => {});
    act(() => void view.queryClient.invalidateQueries({ queryKey: queryKeys.session }));
    await act(() => vi.advanceTimersByTimeAsync(30_000));
    expect(await screen.findByText(t('errors.NETWORK_ERROR'))).toBeTruthy();
    expect(field.closest('[hidden][inert]')).not.toBeNull();
    expect(field.value).toBe('half a form');
  });
});

describe('typing while the PIN is being checked', () => {
  it('keeps the check in progress', async () => {
    const { backend, children } = guardianBackend();
    await backend.activeChild.set(backend.familyId, children.lia);
    backend.account.verifyGuardianPin = () => new Promise<never>(() => {});
    const view = renderApp(gated, { backend, path: '/painel' });
    const pin = await screen.findByLabelText(new RegExp(t('parents.childMode.pinLabel')));
    await view.user.type(pin, '1234{Enter}');
    const leave = screen.getByRole('button', { name: t('parents.childMode.leave') });
    await waitFor(() => expect(leave.getAttribute('aria-busy')).toBe('true'));
    await view.user.type(pin, '{Backspace}');
    expect(leave.getAttribute('aria-busy')).toBe('true');
  });
});

describe('how long a failing check takes', () => {
  it('asks once when there is already a screen to protect', async () => {
    const view = renderApp(gated, { path: '/painel', retries: true });
    await screen.findByText(secret);
    const currentUser = vi.fn(async () => fail(appError('NETWORK_ERROR', 'offline')));
    view.backend.auth.currentUser = currentUser;
    act(() => void view.queryClient.invalidateQueries({ queryKey: queryKeys.session }));
    await screen.findByText(t('errors.NETWORK_ERROR'), {}, { timeout: 3000 });
    expect(currentUser).toHaveBeenCalledOnce();
  });
});

describe('the focus around a failed check', () => {
  const screenWith = (
    <SessionGate>
      <h1>Title</h1>
      <input aria-label={secret} />
    </SessionGate>
  );

  async function failAndRecover(view: ReturnType<typeof renderApp>) {
    const { currentUser } = view.backend.auth;
    view.backend.auth.currentUser = async () => fail(appError('NETWORK_ERROR', 'offline'));
    await act(() => view.queryClient.invalidateQueries({ queryKey: queryKeys.session }));
    await screen.findByText(t('errors.NETWORK_ERROR'));
    const whileFailed = document.activeElement;
    view.backend.auth.currentUser = currentUser;
    await view.user.click(screen.getByRole('button', { name: t('common.actions.tryAgain') }));
    await waitFor(() => expect(screen.queryByText(t('errors.NETWORK_ERROR'))).toBeNull());
    return whileFailed;
  }

  it('goes to the failure and back to the field that had it', async () => {
    const view = renderApp(screenWith, { path: '/familia' });
    const field = await screen.findByLabelText(secret);
    await view.user.click(field);
    const whileFailed = await failAndRecover(view);
    expect(whileFailed?.textContent).toContain(t('errors.NETWORK_ERROR'));
    await waitFor(() => expect(document.activeElement).toBe(field));
  });

  it('goes to the heading when nothing on the screen had it', async () => {
    const view = renderApp(screenWith, { path: '/familia' });
    await screen.findByLabelText(secret);
    await failAndRecover(view);
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('heading')));
  });
});

describe('the page asked for before signing in', () => {
  it('keeps its query string', async () => {
    const view = renderApp(gated, {
      backend: signedOutBackend().backend,
      path: '/criancas/parear?crianca=abc',
    });
    await waitFor(() =>
      expect(view.router.path).toBe('/entrar?next=%2Fcriancas%2Fparear%3Fcrianca%3Dabc'),
    );
  });
});
