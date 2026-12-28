// @vitest-environment jsdom
import { appError } from '@app/application';
import { fail } from '@app/domain';
import { t } from '@app/i18n';
import { onlineManager } from '@tanstack/react-query';
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PairingScreen } from '@/modules/children';
import { queryKeys } from '@/shared';
import {
  cached,
  emptyBackend,
  expectNoAxeViolations,
  guardianBackend,
  renderApp,
  signedOutBackend,
} from '@/testing/render';
import {
  NewPasswordScreen,
  PinScreen,
  RecoveryRequestScreen,
  SignInScreen,
  SignUpScreen,
  SignUpStepGate,
} from '.';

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
    ['/entrar?next=%2Fcriancas%2Fparear%3Fcrianca%3Dabc', '/criancas/parear?crianca=abc'],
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

/**
 * Next keeps its own copy of the address and updates it on `replaceState`, unless the state carries
 * its mark: then it takes the call for its own and keeps the old copy.
 */
function routerCopy() {
  let known: string | undefined;
  const state = vi.spyOn(window.history, 'state', 'get').mockReturnValue({ __NA: true });
  const native = window.history.replaceState.bind(window.history);
  const replaceState = vi
    .spyOn(window.history, 'replaceState')
    .mockImplementation((data: { __NA?: boolean } | null, unused, url) => {
      known = data?.__NA ? known : String(url);
      native(data, unused, url);
    });
  return {
    address: () => known,
    restore: () => {
      state.mockRestore();
      replaceState.mockRestore();
    },
  };
}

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
    const router = routerCopy();
    const view = renderApp(
      <StrictMode>
        <NewPasswordScreen />
      </StrictMode>,
      { backend, path },
    );
    const password = await findField(t('parents.recovery.newPassword'));
    expect(exchange).toHaveBeenCalledOnce();
    expect(window.location.search).toBe('');
    expect(router.address()).not.toContain('code=');
    router.restore();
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

  it('takes tokens of the fragment out of the address too', async () => {
    renderApp(<NewPasswordScreen />, {
      backend: signedOutBackend().backend,
      path: '/nova-senha#access_token=abc&refresh_token=def',
    });
    await waitFor(() => expect(window.location.hash).toBe(''));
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

describe('a failed session check while signing up', () => {
  it('keeps what was typed, out of reach, until a check answers', async () => {
    const backend = emptyBackend();
    const view = renderApp(<SignUpScreen />, { backend, path: '/cadastro' });
    const name = (await findField(t('parents.auth.name'))) as HTMLInputElement;
    await view.user.type(name, 'Carla');

    const { currentUser } = backend.auth;
    backend.auth.currentUser = async () => fail(appError('NETWORK_ERROR', 'offline'));
    await act(() => view.queryClient.invalidateQueries({ queryKey: queryKeys.session }));
    expect(await screen.findByText(t('errors.NETWORK_ERROR'))).toBeTruthy();
    expect(name.isConnected).toBe(true);
    expect(name.closest('[hidden][inert]')).not.toBeNull();

    backend.auth.currentUser = currentUser;
    await view.user.click(button(t('common.actions.tryAgain')));
    await waitFor(() => expect(name.closest('[hidden]')).toBeNull());
    expect(name.value).toBe('Carla');
  });
});

describe('an error leaves as its field is corrected', () => {
  const gone = (key: Parameters<typeof t>[0]) => expect(screen.queryByText(t(key))).toBeNull();

  it('on sign up, one field at a time and without moving the focus', async () => {
    const view = renderApp(<SignUpScreen />, { backend: emptyBackend(), path: '/cadastro' });
    await findField(t('parents.auth.name'));
    await view.user.click(button(t('parents.auth.signUpCta')));
    expect(screen.getByText(t('parents.auth.nameMissing'))).toBeTruthy();

    await view.user.type(field(t('parents.auth.email')), 'c');
    gone('parents.auth.emailMissing');
    expect(screen.getByText(t('parents.auth.nameMissing'))).toBeTruthy();
    expect(document.activeElement).toBe(field(t('parents.auth.email')));

    await view.user.type(field(t('parents.auth.name')), 'C');
    gone('parents.auth.nameMissing');
    await view.user.type(field(t('parents.auth.password')), 'x');
    gone('parents.auth.weakPassword');
    await view.user.click(field(t('parents.auth.consent')));
    gone('parents.auth.consentMissing');
  });

  it('on an e-mail the server said is taken', async () => {
    const view = renderApp(<SignUpScreen />, {
      backend: signedOutBackend().backend,
      path: '/cadastro',
    });
    await view.user.type(await findField(t('parents.auth.name')), 'Carla');
    await view.user.type(field(t('parents.auth.email')), 'ana@exemplo.com');
    await view.user.type(field(t('parents.auth.password')), 'senha-muito-boa');
    await view.user.click(field(t('parents.auth.consent')));
    await view.user.click(button(t('parents.auth.signUpCta')));
    expect(await screen.findByText(t('parents.auth.emailUsed'))).toBeTruthy();
    await view.user.type(field(t('parents.auth.email')), 'x');
    gone('parents.auth.emailUsed');
  });

  it('on sign in', async () => {
    const view = renderApp(<SignInScreen />, { backend: signedOutBackend().backend });
    await findField(t('parents.auth.email'));
    await view.user.click(button(t('parents.auth.signIn')));
    await view.user.type(field(t('parents.auth.email')), 'a');
    gone('parents.auth.emailMissing');
    await view.user.type(field(t('parents.auth.password')), 'a');
    gone('parents.auth.passwordMissing');
  });

  it('on recovery and on the PIN', async () => {
    const recovery = renderApp(<RecoveryRequestScreen />, {
      backend: signedOutBackend().backend,
    });
    await findField(t('parents.auth.email'));
    await recovery.user.click(button(t('parents.recovery.send')));
    await recovery.user.type(field(t('parents.auth.email')), 'a');
    gone('parents.auth.emailMissing');
    recovery.unmount();

    const family = guardianBackend();
    family.backend.guardianPin = undefined;
    family.backend.children.clear();
    const pin = renderApp(<PinScreen />, { backend: family.backend, path: '/cadastro/pin' });
    await pin.user.type(await findField(t('parents.pin.label')), '1{Enter}');
    expect(screen.getByText(t('parents.pin.fourDigits'))).toBeTruthy();
    await pin.user.click(screen.getByRole('button', { name: '2' }));
    gone('parents.pin.fourDigits');
  });
});

describe('secrets stay out of the command cache', () => {
  it('after a sign in', async () => {
    const view = renderApp(<SignInScreen />, { backend: signedOutBackend().backend });
    await view.user.type(await findField(t('parents.auth.email')), 'ana@demo.dev');
    await view.user.type(field(t('parents.auth.password')), 'senha-secreta{Enter}');
    await screen.findByRole('alert');
    expect(cached(view.queryClient)).not.toContain('senha-secreta');
  });

  it('after a sign up', async () => {
    const view = renderApp(<SignUpScreen />, { backend: emptyBackend(), path: '/cadastro' });
    await view.user.type(await findField(t('parents.auth.name')), 'Carla');
    await view.user.type(field(t('parents.auth.email')), 'carla@demo.dev');
    await view.user.type(field(t('parents.auth.password')), 'senha-secreta');
    await view.user.click(field(t('parents.auth.consent')));
    await view.user.click(button(t('parents.auth.signUpCta')));
    await waitFor(() => expect(view.router.path).toBe('/cadastro/pin'));
    expect(cached(view.queryClient)).not.toContain('senha-secreta');
  });

  it('after a PIN and the refusal of a new password', async () => {
    const family = guardianBackend();
    family.backend.guardianPin = undefined;
    family.backend.children.clear();
    const view = renderApp(<PinScreen />, { backend: family.backend, path: '/cadastro/pin' });
    await view.user.type(await findField(t('parents.pin.label')), '7391{Enter}');
    await view.user.type(await findField(t('parents.pin.confirmLabel')), '7391{Enter}');
    await waitFor(() => expect(view.router.path).toBe('/cadastro/crianca'));
    expect(cached(view.queryClient)).not.toContain('7391');
  });

  it('forgets a refused PIN when starting over', async () => {
    const family = guardianBackend();
    family.backend.guardianPin = undefined;
    family.backend.children.clear();
    family.backend.account.setGuardianPin = async () => fail(appError('NETWORK_ERROR', 'offline'));
    const view = renderApp(<PinScreen />, { backend: family.backend, path: '/cadastro/pin' });
    await view.user.type(await findField(t('parents.pin.label')), '7391{Enter}');
    await view.user.type(await findField(t('parents.pin.confirmLabel')), '7391{Enter}');
    expect(await screen.findByText(t('errors.NETWORK_ERROR'))).toBeTruthy();
    expect(cached(view.queryClient)).not.toContain('7391');
    await view.user.click(button(t('parents.pin.startOver')));
    expect(screen.queryByText(t('errors.NETWORK_ERROR'))).toBeNull();
  });

  it('promises no setting that does not exist', async () => {
    const family = guardianBackend();
    family.backend.guardianPin = undefined;
    family.backend.children.clear();
    renderApp(<PinScreen />, { backend: family.backend, path: '/cadastro/pin' });
    await findField(t('parents.pin.label'));
    expect(document.body.textContent).toContain(t('parents.pin.whyChild'));
    expect(document.body.textContent).not.toContain(t('parents.nav.settings'));
  });
});

const offline = async () => fail(appError('NETWORK_ERROR', 'offline'));
const outOfReach = (element: Element) => element.closest('[hidden][inert]') !== null;
const recheck = (view: ReturnType<typeof renderApp>, queryKey: readonly string[]) =>
  act(() => view.queryClient.invalidateQueries({ queryKey }));

function withoutPin() {
  const family = guardianBackend();
  family.backend.guardianPin = undefined;
  family.backend.children.clear();
  return family.backend;
}

describe('a failed re-check keeps what is on screen', () => {
  it.each(['session', 'children'] as const)('after the PIN, when %s fails', async (query) => {
    const view = renderApp(
      <SignUpStepGate>
        <input aria-label="kept" />
      </SignUpStepGate>,
      { path: '/cadastro/crianca' },
    );
    const kept = await screen.findByLabelText('kept');
    if (query === 'session') view.backend.auth.currentUser = offline;
    else view.backend.childRepository.list = offline;
    await recheck(view, queryKeys[query]);
    expect(await screen.findByText(t('errors.NETWORK_ERROR'))).toBeTruthy();
    expect(kept.isConnected).toBe(true);
    expect(outOfReach(kept)).toBe(true);
  });

  it('on the PIN', async () => {
    const backend = withoutPin();
    const view = renderApp(<PinScreen />, { backend, path: '/cadastro/pin' });
    const pin = (await findField(t('parents.pin.label'))) as HTMLInputElement;
    await view.user.type(pin, '73');
    backend.auth.currentUser = offline;
    await recheck(view, queryKeys.session);
    expect(await screen.findByText(t('errors.NETWORK_ERROR'))).toBeTruthy();
    expect(outOfReach(pin)).toBe(true);
    expect(pin.value).toBe('73');
  });

  it('on the new password', async () => {
    const backend = signedOutBackend().backend;
    await backend.auth.requestPasswordReset('ana@exemplo.com', 'http://localhost:3000/nova-senha');
    const link = new URL(backend.lastRecoveryUrl as string);
    const view = renderApp(<NewPasswordScreen />, { backend, path: link.pathname + link.search });
    const password = (await findField(t('parents.recovery.newPassword'))) as HTMLInputElement;
    await view.user.type(password, 'meia');
    backend.auth.currentUser = offline;
    await recheck(view, queryKeys.session);
    expect(await screen.findByText(t('errors.NETWORK_ERROR'))).toBeTruthy();
    expect(outOfReach(password)).toBe(true);
    expect(password.value).toBe('meia');
  });
});

describe('a command sent offline', () => {
  afterEach(() => onlineManager.setOnline(true));

  it('fails at once and is not sent when the network returns', async () => {
    const backend = withoutPin();
    const save = vi.spyOn(backend.account, 'setGuardianPin');
    const view = renderApp(<PinScreen />, { backend, path: '/cadastro/pin' });
    await view.user.type(await findField(t('parents.pin.label')), '7391{Enter}');
    onlineManager.setOnline(false);
    await view.user.type(await findField(t('parents.pin.confirmLabel')), '7391{Enter}');
    expect(await screen.findByText(t('errors.NETWORK_ERROR'))).toBeTruthy();
    await act(async () => onlineManager.setOnline(true));
    expect(save).not.toHaveBeenCalled();
  });

  it('says that signing out did not happen', async () => {
    const backend = signedOutBackend().backend;
    await backend.auth.requestPasswordReset('ana@exemplo.com', 'http://localhost:3000/nova-senha');
    const link = new URL(backend.lastRecoveryUrl as string);
    const signOut = vi.spyOn(backend.auth, 'signOut');
    const view = renderApp(<NewPasswordScreen />, { backend, path: link.pathname + link.search });
    await findField(t('parents.recovery.newPassword'));
    onlineManager.setOnline(false);
    await view.user.click(button(t('parents.auth.useOtherAccount')));
    expect(await screen.findByText(t('errors.NETWORK_ERROR'))).toBeTruthy();
    await act(async () => onlineManager.setOnline(true));
    expect(signOut).not.toHaveBeenCalled();
  });

  it('is refused for a screen command too', async () => {
    const backend = signedOutBackend().backend;
    const send = vi.spyOn(backend.auth, 'requestPasswordReset');
    const view = renderApp(<RecoveryRequestScreen />, { backend });
    await view.user.type(await findField(t('parents.auth.email')), 'ana@exemplo.com');
    onlineManager.setOnline(false);
    await view.user.click(button(t('parents.recovery.send')));
    expect(await screen.findByText(t('errors.NETWORK_ERROR'))).toBeTruthy();
    await act(async () => onlineManager.setOnline(true));
    expect(send).not.toHaveBeenCalled();
  });
});

describe('the family step of another account', () => {
  it('starts empty', async () => {
    const backend = emptyBackend();
    await backend.auth.signUp({ email: 'carla@demo.dev', password: 'senha-muito-boa' });
    const view = renderApp(<SignUpScreen />, { backend, path: '/cadastro' });
    await view.user.type(await findField(t('parents.auth.name')), 'Carla');

    backend.users.set('bia-user', { id: 'bia-user', isAnonymous: false });
    backend.currentUserId = 'bia-user';
    await recheck(view, queryKeys.session);
    await waitFor(() => expect((field(t('parents.auth.name')) as HTMLInputElement).value).toBe(''));
  });
});

describe('the new password rule', () => {
  it('is read once when the password is too short', async () => {
    const backend = signedOutBackend().backend;
    await backend.auth.requestPasswordReset('ana@exemplo.com', 'http://localhost:3000/nova-senha');
    const link = new URL(backend.lastRecoveryUrl as string);
    const view = renderApp(<NewPasswordScreen />, { backend, path: link.pathname + link.search });
    await view.user.type(await findField(t('parents.recovery.newPassword')), 'curta{Enter}');
    expect(screen.getAllByText(t('parents.auth.weakPassword'))).toHaveLength(1);
  });
});

describe('another account at the same step', () => {
  /** Another tab signed in: a second user, in the family given. */
  async function switchTo(view: ReturnType<typeof renderApp>, familyId?: string) {
    const backend = view.backend;
    backend.users.set('bia-user', { id: 'bia-user', isAnonymous: false });
    backend.guardians.push({
      id: 'bia',
      displayName: 'Bia',
      userId: 'bia-user',
      ...(familyId ? { familyId } : {}),
    });
    backend.currentUserId = 'bia-user';
    await recheck(view, queryKeys.session);
  }
  const value = (label: string) => (field(label) as HTMLInputElement).value;

  it('starts the screens after the PIN over', async () => {
    const view = renderApp(
      <SignUpStepGate>
        <input aria-label="kept" />
      </SignUpStepGate>,
      { path: '/cadastro/crianca' },
    );
    await view.user.type(await screen.findByLabelText('kept'), 'typed');
    await switchTo(view);
    await waitFor(() => expect((screen.getByLabelText('kept') as HTMLInputElement).value).toBe(''));
  });

  it('starts the PIN over', async () => {
    const view = renderApp(<PinScreen />, { backend: withoutPin(), path: '/cadastro/pin' });
    await view.user.type(await findField(t('parents.pin.label')), '7391{Enter}');
    await findField(t('parents.pin.confirmLabel'));
    await switchTo(view, 'another-family');
    await waitFor(() => expect(value(t('parents.pin.label'))).toBe(''));
    expect(screen.queryByLabelText(new RegExp(t('parents.pin.confirmLabel')))).toBeNull();
  });

  it('starts the new password over', async () => {
    const backend = signedOutBackend().backend;
    await backend.auth.requestPasswordReset('ana@exemplo.com', 'http://localhost:3000/nova-senha');
    const link = new URL(backend.lastRecoveryUrl as string);
    const view = renderApp(<NewPasswordScreen />, { backend, path: link.pathname + link.search });
    await view.user.type(await findField(t('parents.recovery.newPassword')), 'meia-senha');
    await backend.recovery.set('bia-user');
    await switchTo(view);
    await waitFor(() => expect(value(t('parents.recovery.newPassword'))).toBe(''));
  });

  it('keeps the pairing code through a failed check of the same account', async () => {
    const view = renderApp(
      <SignUpStepGate>
        <PairingScreen />
      </SignUpStepGate>,
      { path: '/cadastro/parear' },
    );
    await view.user.click(
      await screen.findByRole('button', { name: t('parents.pairing.generate') }),
    );
    const code = (await screen.findByText(/^\d{3} \d{3}$/)).textContent;
    const { currentUser } = view.backend.auth;
    view.backend.auth.currentUser = offline;
    await recheck(view, queryKeys.session);
    await screen.findByText(t('errors.NETWORK_ERROR'));
    view.backend.auth.currentUser = currentUser;
    await recheck(view, queryKeys.session);
    await waitFor(() => expect(screen.queryByText(t('errors.NETWORK_ERROR'))).toBeNull());
    expect(screen.getByText(/^\d{3} \d{3}$/).textContent).toBe(code);
  });
});
