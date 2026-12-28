// @vitest-environment jsdom
import { appError } from '@app/application';
import { fail, ok } from '@app/domain';
import { t } from '@app/i18n';
import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { expectNoAxeViolations, guardianBackend, renderApp } from '@/testing/render';
import { ChildrenScreen, FirstChildScreen, PairingScreen } from '.';

const nickname = () => screen.getByLabelText(new RegExp(`^${t('parents.children.nickname')}`));
const button = (name: string) => screen.getByRole('button', { name });

describe('children list', () => {
  it('lists, edits and archives', async () => {
    const view = renderApp(<ChildrenScreen />, { path: '/criancas' });
    expect(await screen.findByText('Lia')).toBeTruthy();
    await expectNoAxeViolations(view.container);

    await view.user.click(button(t('parents.children.editName', { name: 'Lia' })));
    await view.user.clear(nickname());
    await view.user.type(nickname(), 'Liz{Enter}');
    expect(await screen.findByText('Liz')).toBeTruthy();

    await view.user.click(button(t('parents.children.archiveName', { name: 'Theo' })));
    const dialog = screen.getByRole('dialog');
    await view.user.click(
      within(dialog).getByRole('button', { name: t('parents.children.archive') }),
    );
    await waitFor(() => expect(screen.queryByText('Theo')).toBeNull());
  });

  // A button disabled under the focus drops it, and the dialog stops hearing Escape.
  it('keeps the confirm button focusable while archiving, still sending it once', async () => {
    const view = renderApp(<ChildrenScreen />, { path: '/criancas' });
    await view.user.click(
      await screen.findByRole('button', {
        name: t('parents.children.archiveName', { name: 'Theo' }),
      }),
    );
    const save = vi.fn(() => new Promise<never>(() => {}));
    view.backend.childRepository.save = save;
    const confirm = within(screen.getByRole('dialog')).getByRole('button', {
      name: t('parents.children.archive'),
    }) as HTMLButtonElement;
    await view.user.click(confirm);
    await view.user.click(confirm);
    expect(confirm.disabled).toBe(false);
    expect(save).toHaveBeenCalledOnce();
    await waitFor(() => expect(confirm.getAttribute('aria-busy')).toBe('true'));
  });

  it('announces inside the dialog that archiving did not work', async () => {
    const view = renderApp(<ChildrenScreen />, { path: '/criancas' });
    await view.user.click(
      await screen.findByRole('button', {
        name: t('parents.children.archiveName', { name: 'Theo' }),
      }),
    );
    view.backend.childRepository.save = async () => fail(appError('NETWORK_ERROR', 'offline'));
    const dialog = screen.getByRole('dialog');
    await view.user.click(
      within(dialog).getByRole('button', { name: t('parents.children.archive') }),
    );
    expect((await within(dialog).findByRole('alert')).textContent).toContain(
      t('errors.NETWORK_ERROR'),
    );
  });

  it('adds a child, refusing an empty nickname next to the field', async () => {
    const view = renderApp(<ChildrenScreen />, { path: '/criancas' });
    await view.user.click(await screen.findByRole('button', { name: t('parents.children.add') }));
    await view.user.click(button(t('parents.children.save')));
    expect(await screen.findByText(t('parents.children.nicknameMissing'))).toBeTruthy();
    expect(document.activeElement).toBe(nickname());

    await view.user.type(nickname(), 'Nina');
    await view.user.click(button(t('parents.children.save')));
    expect(await screen.findByText('Nina')).toBeTruthy();
  });

  it('shows the empty state', async () => {
    const { backend } = guardianBackend();
    backend.children.clear();
    renderApp(<ChildrenScreen />, { backend, path: '/criancas' });
    expect(await screen.findByText(t('parents.children.empty'))).toBeTruthy();
  });

  it('offers a retry when the list cannot be loaded', async () => {
    const { backend } = guardianBackend();
    const list = backend.childRepository.list;
    backend.childRepository.list = async () => fail(appError('NETWORK_ERROR', 'offline'));
    const view = renderApp(<ChildrenScreen />, { backend, path: '/criancas' });
    expect(await screen.findByText(t('errors.NETWORK_ERROR'))).toBeTruthy();
    backend.childRepository.list = list;
    await view.user.click(button(t('common.actions.tryAgain')));
    expect(await screen.findByText('Lia')).toBeTruthy();
  });
});

describe('first child', () => {
  it('registers the child and goes on to pairing, once', async () => {
    const { backend } = guardianBackend();
    backend.children.clear();
    const save = vi.spyOn(backend.childRepository, 'save');
    const view = renderApp(<FirstChildScreen />, { backend, path: '/cadastro/crianca' });
    await view.user.type(
      await screen.findByLabelText(new RegExp(`^${t('parents.children.nickname')}`)),
      'Nina',
    );
    await view.user.dblClick(button(t('parents.children.save')));
    await waitFor(() => expect(view.router.url.pathname).toBe('/cadastro/parear'));
    expect(save).toHaveBeenCalledOnce();
    const [child] = [...backend.children.values()];
    expect(view.router.url.searchParams.get('crianca')).toBe(child?.id);
  });
});

describe('pairing', () => {
  it('shows a code with its expiry, copies it and makes another', async () => {
    const view = renderApp(<PairingScreen />, { path: '/criancas/parear' });
    const copy = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: copy },
    });
    await view.user.click(
      await screen.findByRole('button', { name: t('parents.pairing.generate') }),
    );
    const [first] = [...view.backend.pairingCodes.keys()];
    const spoken = t('parents.pairing.codeSpoken', { code: (first as string).split('').join(' ') });
    expect(await screen.findByText(spoken)).toBeTruthy();
    expect(screen.getByText(/Vale por mais (9:5\d|10:00)/)).toBeTruthy();
    await expectNoAxeViolations(view.container);

    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: copy },
    });
    await view.user.click(button(t('parents.pairing.copyCode')));
    expect(copy).toHaveBeenCalledWith(first);

    await view.user.click(button(t('parents.pairing.newCode')));
    await waitFor(() => expect(view.backend.pairingCodes.size).toBe(2));
    expect(screen.queryByRole('button', { name: t('parents.pairing.thisDevice') })).toBeNull();
  });

  it('says when the code has expired and offers another', async () => {
    const { backend } = guardianBackend();
    backend.account.createPairingCode = async () => ({
      success: true,
      data: { code: '123456', expiresAt: new Date(Date.now() - 1000).toISOString() },
    });
    const view = renderApp(<PairingScreen />, { backend, path: '/criancas/parear' });
    await view.user.click(
      await screen.findByRole('button', { name: t('parents.pairing.generate') }),
    );
    expect(await screen.findByText(t('parents.pairing.expired'))).toBeTruthy();
    expect(button(t('parents.pairing.newCode'))).toBeTruthy();
  });

  async function withCode() {
    const view = renderApp(<PairingScreen />, { path: '/criancas/parear' });
    await view.user.click(
      await screen.findByRole('button', { name: t('parents.pairing.generate') }),
    );
    await screen.findByRole('button', { name: t('parents.pairing.copyCode') });
    return view;
  }
  const spoken = (code: string | undefined) =>
    t('parents.pairing.codeSpoken', { code: (code as string).split('').join(' ') });

  it('keeps the focus on the screen through generating codes', async () => {
    const view = await withCode();
    expect(document.activeElement).not.toBe(document.body);
    await view.user.click(button(t('parents.pairing.newCode')));
    await waitFor(() => expect(view.backend.pairingCodes.size).toBe(2));
    const [, second] = [...view.backend.pairingCodes.keys()];
    expect(await screen.findByText(spoken(second))).toBeTruthy();
    expect(document.activeElement).toBe(button(t('parents.pairing.newCode')));
  });

  it('keeps the valid code when a new one cannot be generated', async () => {
    const view = await withCode();
    const [first] = [...view.backend.pairingCodes.keys()];
    view.backend.account.createPairingCode = async () => fail(appError('NETWORK_ERROR', 'offline'));
    await view.user.click(button(t('parents.pairing.newCode')));
    expect(await screen.findByText(t('errors.NETWORK_ERROR'))).toBeTruthy();
    expect(screen.getByText(spoken(first))).toBeTruthy();
  });
});

describe('child form and pairing details', () => {
  it('says once that the nickname is required, and drops its error as it is typed', async () => {
    const view = renderApp(<FirstChildScreen />, { path: '/cadastro/crianca' });
    await screen.findByRole('button', { name: t('parents.children.save') });
    const label = (nickname() as HTMLInputElement).labels?.[0]?.textContent ?? '';
    expect(label.split(t('common.form.required'))).toHaveLength(2);

    await view.user.click(button(t('parents.children.save')));
    expect(screen.getByText(t('parents.children.nicknameMissing'))).toBeTruthy();
    await view.user.type(nickname(), 'N');
    expect(screen.queryByText(t('parents.children.nicknameMissing'))).toBeNull();
  });

  it('never shows more time than a code is valid for', async () => {
    const view = renderApp(<PairingScreen />, { path: '/criancas/parear' });
    view.backend.account.createPairingCode = async () =>
      ok({ code: '123456', expiresAt: new Date(Date.now() + 601_500).toISOString() });
    await view.user.click(
      await screen.findByRole('button', { name: t('parents.pairing.generate') }),
    );
    expect(await screen.findByText(t('parents.pairing.validFor', { time: '10:00' }))).toBeTruthy();
  });
});

describe('accessible names of a child row', () => {
  it('contain the text on screen', async () => {
    const view = renderApp(<ChildrenScreen />, { path: '/criancas' });
    await screen.findByText('Lia');
    for (const control of view.container.querySelectorAll('[aria-label]')) {
      if (!control.textContent) continue;
      expect(control.getAttribute('aria-label')).toContain(control.textContent);
    }
  });
});

describe('focus around the child form', () => {
  const rowButton = (name: string) => button(t('parents.children.editName', { name }));

  async function open(label: () => Promise<HTMLElement>) {
    const view = renderApp(<ChildrenScreen />, { path: '/criancas' });
    const opener = await label();
    opener.focus();
    await view.user.keyboard('{Enter}');
    return view;
  }
  const add = () => screen.findByRole('button', { name: t('parents.children.add') });
  const editLia = () =>
    screen.findByRole('button', { name: t('parents.children.editName', { name: 'Lia' }) });
  const focused = (element: () => Element) =>
    waitFor(() => expect(document.activeElement).toBe(element()));

  it.each([
    ['add', add, () => button(t('parents.children.add'))],
    ['edit', editLia, () => rowButton('Lia')],
  ])('goes into the form and back on cancel (%s)', async (_, opener, back) => {
    const view = await open(opener);
    await focused(nickname);
    await view.user.click(button(t('common.actions.cancel')));
    await focused(back);
  });

  it('goes to the row of the new child after saving', async () => {
    const view = await open(add);
    await view.user.type(nickname(), 'Nina{Enter}');
    await screen.findByText('Nina');
    await focused(() => rowButton('Nina'));
  });

  it('goes back to the row that was edited after saving', async () => {
    const view = await open(editLia);
    await view.user.clear(nickname());
    await view.user.type(nickname(), 'Liz{Enter}');
    await screen.findByText('Liz');
    await focused(() => rowButton('Liz'));
  });
});
