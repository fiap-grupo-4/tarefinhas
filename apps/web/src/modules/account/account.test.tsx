// @vitest-environment jsdom
import { t } from '@app/i18n';
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { StrictMode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import {
  emptyBackend,
  expectNoAxeViolations,
  guardianBackend,
  renderApp,
  signedOutBackend,
} from '@/testing/render';
import { NewPasswordScreen, PinScreen, RecoveryRequestScreen, SignInScreen, SignUpScreen } from '.';

const field = (label: string) => screen.getByLabelText(new RegExp(`^${escape(label)}`));
const findField = (label: string) => screen.findByLabelText(new RegExp(`^${escape(label)}`));
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const button = (name: string) => screen.getByRole('button', { name });

describe('sign in', () => {
  const open = (path = '/entrar') =>
    renderApp(<SignInScreen />, { backend: signedOutBackend().backend, path });

  it('announces each missing field and focuses the first one', async () => {
    const view = open();
    await view.user.click(await screen.findByRole('button', { name: t('parents.auth.signIn') }));

    expect(screen.getAllByRole('alert').map((alert) => alert.textContent)).toEqual([
      t('parents.auth.emailMissing'),
      t('parents.auth.passwordMissing'),
    ]);
    expect(document.activeElement).toBe(field(t('parents.auth.email')));
    await expectNoAxeViolations(view.container);
  });

  it('says when the credentials do not match', async () => {
    const view = open();
    await view.user.type(await findField(t('parents.auth.email')), 'ana@exemplo.com');
    await view.user.type(field(t('parents.auth.password')), 'errada-mesmo{Enter}');
    expect(await screen.findByText(t('parents.auth.signInError'))).toBeTruthy();
    expect(view.router.url.pathname).toBe('/entrar');
  });

  it.each([
    ['/entrar', '/painel'],
    ['/entrar?next=%2Ftarefas', '/tarefas'],
    ['/entrar?next=https%3A%2F%2Fevil.example.com', '/painel'],
  ])('from %s goes to %s', async (path, destination) => {
    const view = open(path);
    await view.user.type(await findField(t('parents.auth.email')), 'ana@exemplo.com');
    await view.user.type(field(t('parents.auth.password')), 'senha-segura{Enter}');
    await waitFor(() => expect(view.router.path).toBe(destination));
  });
});

describe('sign up', () => {
  async function fill(
    view: ReturnType<typeof renderApp>,
    email = 'carla@demo.dev',
    send: (submit: HTMLElement) => unknown = (submit) => view.user.click(submit),
  ) {
    await view.user.type(await findField(t('parents.auth.name')), 'Carla');
    await view.user.type(field(t('parents.auth.email')), email);
    await view.user.type(field(t('parents.auth.password')), 'senha-muito-boa');
    await view.user.click(field(t('parents.auth.consent')));
    await send(button(t('parents.auth.signUpCta')));
  }

  it('requires every field and the consent, announcing each one', async () => {
    const view = renderApp(<SignUpScreen />, { backend: emptyBackend(), path: '/cadastro' });
    await view.user.click(await screen.findByRole('button', { name: t('parents.auth.signUpCta') }));
    expect(screen.getAllByRole('alert').map((alert) => alert.textContent)).toEqual([
      t('parents.auth.nameMissing'),
      t('parents.auth.emailMissing'),
      t('parents.auth.weakPassword'),
      t('parents.auth.consentMissing'),
    ]);
    expect(document.activeElement).toBe(field(t('parents.auth.name')));
    await expectNoAxeViolations(view.container);
  });

  it('creates the account and the family, then asks for the PIN, once per double submit', async () => {
    const backend = emptyBackend();
    const signUp = vi.spyOn(backend.auth, 'signUp');
    const view = renderApp(<SignUpScreen />, { backend, path: '/cadastro' });
    // Two submits before React repaints: the disabled button cannot help, only the form can.
    await fill(view, 'carla@demo.dev', (submit) => {
      const form = submit.closest('form') as HTMLFormElement;
      act(() => {
        fireEvent.submit(form);
        fireEvent.submit(form);
      });
    });
    await waitFor(() => expect(view.router.path).toBe('/cadastro/pin'));
    expect(signUp).toHaveBeenCalledOnce();
    expect(backend.guardians.map((guardian) => guardian.displayName)).toEqual(['Carla']);
  });

  it('points an e-mail already in use to sign in and recovery', async () => {
    const view = renderApp(<SignUpScreen />, {
      backend: signedOutBackend().backend,
      path: '/cadastro',
    });
    await fill(view, 'ana@exemplo.com');
    expect(await screen.findByText(t('parents.auth.emailUsed'))).toBeTruthy();
    expect(screen.getByRole('link', { name: t('parents.auth.recoverLink') })).toBeTruthy();
  });

  it('resumes at the family step when only the account exists', async () => {
    const backend = emptyBackend();
    await backend.auth.signUp({ email: 'carla@demo.dev', password: 'senha-muito-boa' });
    const view = renderApp(<SignUpScreen />, { backend, path: '/cadastro' });

    await view.user.type(await findField(t('parents.auth.name')), 'Carla');
    await view.user.click(field(t('parents.auth.consent')));
    await view.user.click(button(t('parents.auth.createFamily')));
    await waitFor(() => expect(view.router.path).toBe('/cadastro/pin'));
  });

  it('resumes at the first child when the PIN is already set', async () => {
    const { backend } = guardianBackend();
    backend.children.clear();
    const view = renderApp(<SignUpScreen />, { backend, path: '/cadastro' });
    await waitFor(() => expect(view.router.path).toBe('/cadastro/crianca'));
  });
});

describe('set PIN', () => {
  const open = () => {
    const family = guardianBackend();
    family.backend.guardianPin = undefined;
    family.backend.children.clear();
    return renderApp(<PinScreen />, { backend: family.backend, path: '/cadastro/pin' });
  };

  const press = (view: ReturnType<typeof renderApp>, name: string) =>
    view.user.click(screen.getByRole('button', { name }));

  it('asks only for the confirmation again when the two PINs differ', async () => {
    const view = open();
    await view.user.type(await findField(t('parents.pin.label')), '1234{Enter}');
    await view.user.type(await findField(t('parents.pin.confirmLabel')), '4321{Enter}');
    expect(await screen.findByText(t('parents.auth.pinMismatch'))).toBeTruthy();
    const confirmation = field(t('parents.pin.confirmLabel')) as HTMLInputElement;
    expect(confirmation.value).toBe('');
    expect(document.activeElement).toBe(confirmation);
    expect(view.backend.guardianPin).toBeUndefined();
    await expectNoAxeViolations(view.container);
  });

  it('saves a matching PIN, one value per step, and goes on to the first child', async () => {
    const view = open();
    await view.user.type(await findField(t('parents.pin.label')), '1234{Enter}');
    const confirmation = await findField(t('parents.pin.confirmLabel'));
    expect(screen.queryByLabelText(new RegExp(t('parents.pin.label')))).toBeNull();
    expect(document.activeElement).toBe(confirmation);
    await view.user.type(confirmation, '1234{Enter}');
    await waitFor(() => expect(view.router.path).toBe('/cadastro/crianca'));
    expect(view.backend.guardianPin).toBe('1234');
  });

  it('takes the PIN from the keypad, saying how much was typed', async () => {
    const view = open();
    const pin = (await findField(t('parents.pin.label'))) as HTMLInputElement;
    for (const digit of ['1', '2', '3', '9']) await press(view, digit);
    await press(view, t('parents.pin.eraseLast'));
    expect(screen.getByRole('status').textContent).toBe(t('parents.pin.typed', { count: 3 }));
    await press(view, '4');
    expect(pin.value).toBe('1234');
    await press(view, t('parents.pin.clearLabel'));
    expect(pin.value).toBe('');
  });

  it('accepts a pasted PIN and starts over on request', async () => {
    const view = open();
    await view.user.click(await findField(t('parents.pin.label')));
    await view.user.paste('12-34');
    await press(view, t('common.actions.continue'));
    await press(view, t('parents.pin.startOver'));
    expect((field(t('parents.pin.label')) as HTMLInputElement).value).toBe('');
  });

  it('cannot change the PIN from child mode', async () => {
    const { backend, children } = guardianBackend();
    await backend.activeChild.set(backend.familyId, children.lia);
    const view = renderApp(<PinScreen />, { backend, path: '/cadastro/pin' });
    await waitFor(() => expect(view.router.path).toBe('/painel'));
    expect(screen.queryByLabelText(new RegExp(t('parents.pin.confirmLabel')))).toBeNull();
  });
});

describe('recovery request', () => {
  const open = () =>
    renderApp(<RecoveryRequestScreen />, {
      backend: signedOutBackend().backend,
      path: '/recuperar-senha',
    });

  it('sends one link, locks the button and says only the latest works', async () => {
    const view = open();
    const send = vi.spyOn(view.backend.auth, 'requestPasswordReset');
    await view.user.type(await findField(t('parents.auth.email')), 'ana@exemplo.com');
    await view.user.click(button(t('parents.recovery.send')));

    expect(
      await screen.findByText(t('parents.auth.recoverSent', { email: 'ana@exemplo.com' })),
    ).toBeTruthy();
    expect(screen.getByText(t('parents.recovery.sentLatest'))).toBeTruthy();
    expect((button(t('parents.recovery.send')) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.submit(field(t('parents.auth.email')).closest('form') as HTMLFormElement);
    expect(send).toHaveBeenCalledOnce();
    expect(send.mock.calls[0]).toEqual(['ana@exemplo.com', 'http://localhost:3000/nova-senha']);
    await expectNoAxeViolations(view.container);
  });

  it('explains a request made too soon', async () => {
    const view = open();
    view.backend.auth.requestPasswordReset = async () => ({
      success: false,
      error: { code: 'RATE_LIMITED', message: 'x' },
    });
    await view.user.type(await findField(t('parents.auth.email')), 'ana@exemplo.com{Enter}');
    expect(await screen.findByText(t('parents.recovery.alreadySent'))).toBeTruthy();
  });
});

describe('new password', () => {
  async function linkFor() {
    const { backend } = signedOutBackend();
    await backend.auth.requestPasswordReset('ana@exemplo.com', 'http://localhost:3000/nova-senha');
    const link = new URL(backend.lastRecoveryUrl as string);
    return { backend, path: link.pathname + link.search };
  }

  it('spends the link once under strict mode, clears it from the address and saves', async () => {
    const { backend, path } = await linkFor();
    const exchange = vi.spyOn(backend.auth, 'sessionFromRecoveryUrl');
    const view = renderApp(
      <StrictMode>
        <NewPasswordScreen />
      </StrictMode>,
      { backend, path },
    );
    const password = await findField(t('parents.recovery.newPassword'));
    expect(exchange).toHaveBeenCalledOnce();
    expect(window.location.search).toBe('');
    await expectNoAxeViolations(view.container);

    await view.user.type(password, 'outra-senha-boa');
    await view.user.type(field(t('parents.recovery.confirmPassword')), 'diferente-demais{Enter}');
    expect(await screen.findByText(t('parents.recovery.passwordsDiffer'))).toBeTruthy();

    await view.user.clear(field(t('parents.recovery.confirmPassword')));
    await view.user.type(field(t('parents.recovery.confirmPassword')), 'outra-senha-boa{Enter}');
    await waitFor(() => expect(view.router.path).toBe('/painel'));
  });

  it('shows the form even when the first session check answers after the link opened', async () => {
    const { backend, path } = await linkFor();
    const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
    const { currentUser, sessionFromRecoveryUrl } = backend.auth;
    let checks = 0;
    backend.auth.currentUser = async () => {
      const answer = await currentUser();
      if (checks++ === 0) await wait(150);
      return answer;
    };
    backend.auth.sessionFromRecoveryUrl = async (url) => {
      await wait(20);
      return sessionFromRecoveryUrl(url);
    };
    renderApp(<NewPasswordScreen />, { backend, path });

    expect(await findField(t('parents.recovery.newPassword'))).toBeTruthy();
    expect(screen.queryByText(t('parents.recovery.noLink'))).toBeNull();
  });

  it('takes the code out of the address the router knows, not only the address bar', async () => {
    const { backend, path } = await linkFor();
    // Next keeps its own copy of the URL, and skips the sync for a state that carries its mark.
    const state = vi.spyOn(window.history, 'state', 'get').mockReturnValue({ __NA: true });
    const replaceState = vi.spyOn(window.history, 'replaceState');
    renderApp(<NewPasswordScreen />, { backend, path });
    await findField(t('parents.recovery.newPassword'));
    expect(replaceState).toHaveBeenCalledWith(null, '', window.location.pathname);
    replaceState.mockRestore();
    state.mockRestore();
  });

  it.each([
    ['?error_code=otp_expired', 'RECOVERY_LINK_EXPIRED'],
    ['?code=from-another-device', 'RECOVERY_LINK_OTHER_DEVICE'],
    ['?error=server_error', 'RECOVERY_LINK_INVALID'],
  ] as const)('explains the link %s and offers a new one', async (query, code) => {
    const view = renderApp(<NewPasswordScreen />, {
      backend: signedOutBackend().backend,
      path: `/nova-senha${query}`,
    });
    expect(await screen.findByText(t(`errors.${code}`))).toBeTruthy();
    expect(screen.getByRole('link', { name: t('parents.recovery.askAgain') })).toBeTruthy();
  });

  it('does not let a signed-in guardian change the password without a link', async () => {
    renderApp(<NewPasswordScreen />, { path: '/nova-senha' });
    expect(await screen.findByText(t('parents.recovery.noLink'))).toBeTruthy();
    expect(screen.queryByLabelText(new RegExp(t('parents.recovery.newPassword')))).toBeNull();
  });
});
