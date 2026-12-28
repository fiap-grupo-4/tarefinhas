// @vitest-environment jsdom
import { appError } from '@app/application';
import { fail } from '@app/domain';
import { t } from '@app/i18n';
import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  emptyBackend,
  expectNoAxeViolations,
  guardianBackend,
  renderApp,
  signedOutBackend,
} from '@/testing/render';
import { FamilyShell } from './family-shell';
import { SessionGate } from './session-gate';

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
    const current = screen
      .getAllByRole('button', { current: 'page' })
      .map((button) => button.textContent);
    expect(current).toContain(t('parents.nav.tasks'));
    expect(screen.getByRole('link', { name: t('common.a11yNav.skipToContent') })).toBeTruthy();

    await view.user.click(screen.getByRole('button', { name: t('parents.nav.exit') }));
    await waitFor(() => expect(view.router.url.pathname).toBe('/entrar'));
    expect(view.backend.currentUserId).toBeUndefined();
    expect(screen.queryByText(secret)).toBeNull();
    expect(view.queryClient.getQueryData(['children'])).toBeUndefined();
  });
});
