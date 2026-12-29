// @vitest-environment jsdom
import { appError } from '@app/application';
import { fail } from '@app/domain';
import { t } from '@app/i18n';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { useState } from 'react';
import type { UserEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { expectNoAxeViolations, guardianBackend, renderApp } from '@/testing/render';
import { OwnPreferencesSync, SettingsScreen } from '.';
import { queryKeys, SIGN_OUT_KEY, useFamilyRealtime, useSignedOutByChoice } from '@/shared';
import { useDeleteFamily } from './view-models/use-account';
import { LookFollowsSession } from '@/composition/look-follows-session';
import { SessionGate } from '@/composition/session-gate';

const button = (name: string) => screen.getByRole('button', { name });
const radio = (name: string) => screen.getByRole('radio', { name });
const htmlAttribute = (name: string) => document.documentElement.getAttribute(name);

/** The theme cookie is URI-encoded, so assertions read it decoded. */
const decodedCookie = () => decodeURIComponent(document.cookie);

/** The family shell mounts the guardian's own sync next to every screen; the tests do the same. */
function setup() {
  const sample = guardianBackend();
  const view = renderApp(
    <>
      <OwnPreferencesSync guardianId={sample.backend.guardianId} />
      <SettingsScreen />
    </>,
    { backend: sample.backend, path: '/configuracoes' },
  );
  return { ...view, sample };
}

async function chooseProfile(user: UserEvent, name: string) {
  await user.click(await screen.findByRole('radio', { name }));
}

describe('preferences of each profile', () => {
  it('previews a change without saving it, then saves it and applies it to the guardian app', async () => {
    const { user, sample } = setup();
    await screen.findByRole('radiogroup', { name: t('parents.settings.fontLevel') });

    await user.click(radio('130%'));
    expect(screen.getByTestId('settings-preview').getAttribute('style')).toContain('zoom: 1.3');
    expect(htmlAttribute('data-font-level')).toBe('1');
    expect(sample.backend.preferences.get(`GUARDIAN:${sample.backend.guardianId}`)).toBeUndefined();

    await user.click(button(t('parents.settings.save')));
    await waitFor(() =>
      expect(
        sample.backend.preferences.get(`GUARDIAN:${sample.backend.guardianId}`)?.fontLevel,
      ).toBe(3),
    );
    await waitFor(() => expect(htmlAttribute('data-font-level')).toBe('3'));
  });

  it("keeps a child's saved profile off the guardian's own app", async () => {
    const { user, sample } = setup();
    await chooseProfile(user, 'Lia');
    await screen.findByRole('radiogroup', { name: t('parents.settings.contrast') });

    await user.click(radio(t('parents.settings.contrastHigh')));
    expect(htmlAttribute('data-contrast')).toBe('standard');

    await user.click(button(t('parents.settings.save')));
    await waitFor(() =>
      expect(sample.backend.preferences.get(`CHILD:${sample.children.lia}`)?.contrast).toBe('high'),
    );
    expect(htmlAttribute('data-contrast')).toBe('standard');
  });

  it('applies the guardian saved preferences when the app loads on a new device', async () => {
    const { backend } = guardianBackend();
    backend.preferences.set(`GUARDIAN:${backend.guardianId}`, {
      theme: 'dark',
      contrast: 'standard',
      fontFamily: 'readable',
      fontLevel: 2,
      complexity: 'standard',
      reducedMotion: false,
      sounds: true,
      readAloud: false,
      hideClock: false,
      defaultSupport: 'FULL',
      quietHours: null,
    });
    renderApp(<OwnPreferencesSync guardianId={backend.guardianId} />, { backend });
    await waitFor(() => expect(htmlAttribute('data-theme')).toBe('dark'));
    expect(htmlAttribute('data-font-level')).toBe('2');
  });
});

describe('leaving with unsaved changes', () => {
  it('asks before switching profile and discards the draft when told to', async () => {
    const { user, sample } = setup();
    await user.click(await screen.findByRole('radio', { name: '150%' }));
    await chooseProfile(user, 'Lia');

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(t('parents.settings.leaveTitle'))).toBeTruthy();
    await user.click(
      within(dialog).getByRole('button', { name: t('parents.settings.keepEditing') }),
    );
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(
      screen.getByRole('radio', { name: t('parents.settings.profileOwn'), checked: true }),
    ).toBeTruthy();

    await chooseProfile(user, 'Lia');
    const leaving = await screen.findByRole('dialog');
    await user.click(within(leaving).getByRole('button', { name: t('parents.settings.discard') }));
    expect(screen.getByRole('radio', { name: 'Lia', checked: true })).toBeTruthy();
    expect(sample.backend.preferences.get(`GUARDIAN:${sample.backend.guardianId}`)).toBeUndefined();
  });

  it('warns when the tab is closed with changes not saved', async () => {
    const { user } = setup();
    await user.click(await screen.findByRole('radio', { name: '150%' }));
    const closing = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(closing);
    expect(closing.defaultPrevented).toBe(true);
  });
});

describe('quiet hours', () => {
  it('uses a window that starts and ends at different times, and refuses equal ones beside the field', async () => {
    const { user, sample } = setup();
    await user.click(
      await screen.findByRole('switch', { name: new RegExp(t('parents.settings.quietHours')) }),
    );
    const end = screen.getByLabelText(t('parents.settings.quietEnd')) as HTMLInputElement;
    const start = screen.getByLabelText(t('parents.settings.quietStart')) as HTMLInputElement;
    expect(start.value).toBe('20:00');
    expect(end.value).toBe('07:00');

    fireEvent.change(end, { target: { value: '20:00' } });
    await user.click(button(t('parents.settings.save')));
    expect(await screen.findByText(t('parents.settings.quietSame'))).toBeTruthy();
    expect(document.activeElement).toBe(end);
    expect(sample.backend.preferences.get(`GUARDIAN:${sample.backend.guardianId}`)).toBeUndefined();

    fireEvent.change(end, { target: { value: '06:30' } });
    await user.click(button(t('parents.settings.save')));
    await waitFor(() =>
      expect(
        sample.backend.preferences.get(`GUARDIAN:${sample.backend.guardianId}`)?.quietHours,
      ).toEqual({
        start: '20:00',
        end: '06:30',
      }),
    );
  });
});

describe('deleting the family', () => {
  it('needs the PIN and the typed word, and then signs out to the sign in page', async () => {
    const { user, sample, router } = setup();
    const deleteFamily = vi.spyOn(sample.backend.account, 'deleteFamily');
    await user.click(
      await screen.findByRole('button', { name: t('parents.settings.deleteFamily') }),
    );
    const dialog = await screen.findByRole('dialog');
    const action = within(dialog).getByRole('button', { name: t('parents.settings.deleteAction') });
    expect((action as HTMLButtonElement).disabled).toBe(true);

    await user.type(within(dialog).getByLabelText(t('parents.settings.deletePin')), '1234');
    await user.type(
      within(dialog).getByLabelText(t('parents.settings.deleteConfirmLabel')),
      'EXCLUIR',
    );
    await user.click(action);
    await waitFor(() => expect(deleteFamily).toHaveBeenCalledWith('1234'));
    await waitFor(() => expect(router.path).toBe('/entrar'));
  });

  it('shows a wrong PIN beside the field and keeps the family', async () => {
    const { user, sample, router } = setup();
    await user.click(
      await screen.findByRole('button', { name: t('parents.settings.deleteFamily') }),
    );
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText(t('parents.settings.deletePin')), '0000');
    await user.type(
      within(dialog).getByLabelText(t('parents.settings.deleteConfirmLabel')),
      'EXCLUIR',
    );
    await user.click(
      within(dialog).getByRole('button', { name: t('parents.settings.deleteAction') }),
    );
    expect(await within(dialog).findByText(t('parents.settings.deleteWrongPin'))).toBeTruthy();
    expect(sample.backend.children.size).toBeGreaterThan(0);
    expect(router.path).toBe('/configuracoes');
  });
});

it('has no control to change the PIN here', async () => {
  setup();
  await screen.findByRole('radiogroup', { name: t('parents.settings.fontLevel') });
  expect(screen.queryByRole('button', { name: /PIN/ })).toBeNull();
});

it('passes axe on the screen', async () => {
  const view = setup();
  await screen.findByRole('radiogroup', { name: t('parents.settings.fontLevel') });
  await expectNoAxeViolations(view.container);
});

describe('deleting the family, again', () => {
  it('forgets the PIN and the word on cancel: reopening shows an empty, disabled form', async () => {
    const { user } = setup();
    await user.click(
      await screen.findByRole('button', { name: t('parents.settings.deleteFamily') }),
    );
    let dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText(t('parents.settings.deletePin')), '1234');
    await user.type(
      within(dialog).getByLabelText(t('parents.settings.deleteConfirmLabel')),
      'EXCLUIR',
    );
    await user.click(within(dialog).getByRole('button', { name: t('common.actions.cancel') }));
    expect(screen.queryByRole('dialog')).toBeNull();

    await user.click(screen.getByRole('button', { name: t('parents.settings.deleteFamily') }));
    dialog = await screen.findByRole('dialog');
    expect(
      (within(dialog).getByLabelText(t('parents.settings.deletePin')) as HTMLInputElement).value,
    ).toBe('');
    expect(
      (within(dialog).getByLabelText(t('parents.settings.deleteConfirmLabel')) as HTMLInputElement)
        .value,
    ).toBe('');
    expect(
      (
        within(dialog).getByRole('button', {
          name: t('parents.settings.deleteAction'),
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
  });

  it('hides the PIN as it is typed', async () => {
    const { user } = setup();
    await user.click(
      await screen.findByRole('button', { name: t('parents.settings.deleteFamily') }),
    );
    const dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).getByLabelText(t('parents.settings.deletePin')).getAttribute('type'),
    ).toBe('password');
  });

  it('moves the focus to the PIN field when the PIN is refused', async () => {
    const { user } = setup();
    await user.click(
      await screen.findByRole('button', { name: t('parents.settings.deleteFamily') }),
    );
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText(t('parents.settings.deletePin')), '0000');
    await user.type(
      within(dialog).getByLabelText(t('parents.settings.deleteConfirmLabel')),
      'EXCLUIR',
    );
    await user.click(
      within(dialog).getByRole('button', { name: t('parents.settings.deleteAction') }),
    );
    await within(dialog).findByText(t('parents.settings.deleteWrongPin'));
    expect(document.activeElement).toBe(
      within(dialog).getByLabelText(t('parents.settings.deletePin')),
    );
  });
});

const darkSaved = {
  theme: 'dark' as const,
  contrast: 'standard' as const,
  fontFamily: 'default' as const,
  fontLevel: 2 as const,
  complexity: 'standard' as const,
  reducedMotion: false,
  sounds: true,
  readAloud: false,
  hideClock: false,
  defaultSupport: 'FULL' as const,
  quietHours: null,
};

describe('the look follows the signed-in guardian', () => {
  it('shows the defaults for a guardian without saved preferences, not the previous look', async () => {
    const { backend } = guardianBackend();
    backend.preferences.set(`GUARDIAN:${backend.guardianId}`, darkSaved);
    function Switching() {
      const [guardianId, setGuardianId] = useState(backend.guardianId);
      return (
        <>
          <button onClick={() => setGuardianId('00000000-0000-4000-8000-0000000000ff')}>
            trocar
          </button>
          <OwnPreferencesSync guardianId={guardianId} />
        </>
      );
    }
    const view = renderApp(<Switching />, { backend });
    await waitFor(() => expect(htmlAttribute('data-theme')).toBe('dark'));
    await view.user.click(screen.getByRole('button', { name: 'trocar' }));
    await waitFor(() => expect(htmlAttribute('data-theme')).toBe('light'));
    expect(htmlAttribute('data-font-level')).toBe('1');
  });

  it('does not carry the reduced motion of the previous guardian to the next one', async () => {
    const { backend } = guardianBackend();
    backend.preferences.set(`GUARDIAN:${backend.guardianId}`, {
      ...darkSaved,
      reducedMotion: true,
    });
    function Switching() {
      const [guardianId, setGuardianId] = useState(backend.guardianId);
      return (
        <>
          <button onClick={() => setGuardianId('00000000-0000-4000-8000-0000000000ff')}>
            trocar
          </button>
          <OwnPreferencesSync guardianId={guardianId} />
        </>
      );
    }
    const view = renderApp(<Switching />, { backend });
    await waitFor(() => expect(htmlAttribute('data-motion')).toBe('reduced'));
    await view.user.click(screen.getByRole('button', { name: 'trocar' }));
    await waitFor(() => expect(htmlAttribute('data-motion')).toBe('enabled'));
  });

  it('leaves reduced motion to the system when the guardian never chose it', async () => {
    const original = window.matchMedia;
    window.matchMedia = ((query: string) => ({
      matches: query.includes('reduce'),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    })) as unknown as typeof window.matchMedia;
    try {
      const { backend } = guardianBackend();
      backend.preferences.set(`GUARDIAN:${backend.guardianId}`, darkSaved);
      renderApp(<OwnPreferencesSync guardianId={backend.guardianId} />, { backend });
      await waitFor(() => expect(htmlAttribute('data-theme')).toBe('dark'));
      expect(htmlAttribute('data-motion')).toBe('reduced');
    } finally {
      window.matchMedia = original;
    }
  });
});

function emitFamilyEvent(backend: ReturnType<typeof guardianBackend>['backend'], topic: string) {
  for (const listener of backend.listeners) listener({ topic, type: 'UPDATE' } as never);
}

function RealtimeFor({ familyId }: { familyId: string }) {
  useFamilyRealtime(familyId);
  return null;
}

describe('a change from another device', () => {
  it('reaches the form without counting as an unsaved change', async () => {
    const sample = guardianBackend();
    const { backend } = sample;
    renderApp(
      <>
        <RealtimeFor familyId={backend.familyId} />
        <SettingsScreen />
      </>,
      { backend, path: '/configuracoes' },
    );
    await screen.findByRole('radio', { name: '100%', checked: true });
    backend.preferences.set(`GUARDIAN:${backend.guardianId}`, { ...darkSaved, fontLevel: 3 });
    emitFamilyEvent(backend, 'preferences');
    expect(await screen.findByRole('radio', { name: '130%', checked: true })).toBeTruthy();
    expect(
      (screen.getByRole('button', { name: t('parents.settings.save') }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
  });

  it('goes back to a value the guardian reverted, so a later save from another device reaches the form', async () => {
    const sample = guardianBackend();
    const { backend } = sample;
    const view = renderApp(
      <>
        <RealtimeFor familyId={backend.familyId} />
        <SettingsScreen />
      </>,
      { backend, path: '/configuracoes' },
    );
    await view.user.click(await screen.findByRole('radio', { name: '150%' }));
    await view.user.click(screen.getByRole('radio', { name: '100%' }));
    backend.preferences.set(`GUARDIAN:${backend.guardianId}`, { ...darkSaved, fontLevel: 3 });
    emitFamilyEvent(backend, 'preferences');
    expect(await screen.findByRole('radio', { name: '130%', checked: true })).toBeTruthy();
  });

  it('keeps an undo made while the save is running, so the form ends where the guardian left it', async () => {
    const sample = guardianBackend();
    const { backend } = sample;
    const view = renderApp(<SettingsScreen />, { backend, path: '/configuracoes' });
    const originalSave = backend.preferencesRepository.save;
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    vi.spyOn(backend.preferencesRepository, 'save').mockImplementationOnce(
      async (profile, prefs) => {
        await gate;
        return originalSave(profile, prefs);
      },
    );
    await view.user.click(await screen.findByRole('radio', { name: '150%' }));
    await view.user.click(button(t('parents.settings.save')));
    await view.user.click(radio('100%'));
    release();
    await waitFor(() =>
      expect(backend.preferences.get(`GUARDIAN:${backend.guardianId}`)?.fontLevel).toBe(4),
    );
    expect(await screen.findByRole('radio', { name: '100%', checked: true })).toBeTruthy();
    expect((button(t('parents.settings.save')) as HTMLButtonElement).disabled).toBe(false);
  });

  it('keeps an edit made while the save is running, and leaves it unsaved', async () => {
    const sample = guardianBackend();
    const { backend } = sample;
    const view = renderApp(<SettingsScreen />, { backend, path: '/configuracoes' });
    const originalSave = backend.preferencesRepository.save;
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    vi.spyOn(backend.preferencesRepository, 'save').mockImplementationOnce(
      async (profile, prefs) => {
        await gate;
        return originalSave(profile, prefs);
      },
    );
    await view.user.click(await screen.findByRole('radio', { name: '150%' }));
    await view.user.click(button(t('parents.settings.save')));
    await view.user.click(radio('Escuro'));
    release();
    await waitFor(() =>
      expect(backend.preferences.get(`GUARDIAN:${backend.guardianId}`)?.fontLevel).toBe(4),
    );
    expect(await screen.findByRole('radio', { name: 'Escuro', checked: true })).toBeTruthy();
    expect((button(t('parents.settings.save')) as HTMLButtonElement).disabled).toBe(false);
  });

  it('keeps the guardian edits and saves them on top of the new values', async () => {
    const sample = guardianBackend();
    const { backend } = sample;
    const view = renderApp(
      <>
        <RealtimeFor familyId={backend.familyId} />
        <SettingsScreen />
      </>,
      { backend, path: '/configuracoes' },
    );
    await view.user.click(await screen.findByRole('radio', { name: '150%' }));
    backend.preferences.set(`GUARDIAN:${backend.guardianId}`, { ...darkSaved, sounds: false });
    emitFamilyEvent(backend, 'preferences');
    await waitFor(() =>
      expect(screen.getByRole('radio', { name: 'Escuro', checked: true })).toBeTruthy(),
    );
    expect(screen.getByRole('radio', { name: '150%', checked: true })).toBeTruthy();

    await view.user.click(screen.getByRole('button', { name: t('parents.settings.save') }));
    await waitFor(() =>
      expect(backend.preferences.get(`GUARDIAN:${backend.guardianId}`)).toMatchObject({
        theme: 'dark',
        fontLevel: 4,
        sounds: false,
      }),
    );
  });
});

describe('the guardian preview', () => {
  it('shows the name of a real child of the family, not a fixed name', async () => {
    const sample = guardianBackend();
    const { backend } = sample;
    backend.children.clear();
    backend.children.set('child-bia', {
      id: 'child-bia',
      familyId: backend.familyId,
      nickname: 'Bia',
      avatar: 'fox',
      schoolStage: 'ELEMENTARY_1',
      archived: false,
    });
    renderApp(<SettingsScreen />, { backend, path: '/configuracoes' });
    const preview = await screen.findByTestId('settings-preview');
    expect(within(preview).getByText('Aguardando')).toBeTruthy();
    expect(await within(preview).findByText('Bia')).toBeTruthy();
    expect(within(preview).queryByText('Lia')).toBeNull();
  });

  it('shows a neutral example when the family has no child yet', async () => {
    const sample = guardianBackend();
    sample.backend.children.clear();
    renderApp(<SettingsScreen />, { backend: sample.backend, path: '/configuracoes' });
    const preview = await screen.findByTestId('settings-preview');
    expect(within(preview).getByText(t('parents.settings.previewSampleChildNone'))).toBeTruthy();
  });
});

describe('the preview', () => {
  it('draws the draft at its own level, not at the level of the app', async () => {
    const { user } = setup();
    await user.click(await screen.findByRole('radio', { name: '130%' }));
    expect(screen.getByTestId('settings-preview').getAttribute('style')).toContain('zoom: 1.3');
    expect(screen.getByTestId('settings-preview').getAttribute('data-font-level')).toBeNull();
  });
});

describe('focus while the preferences save', () => {
  it('keeps the focus on Salvar while the save is held, and a second press sends nothing', async () => {
    const { user, sample } = setup();
    const originalSave = sample.backend.preferencesRepository.save;
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const save = vi
      .spyOn(sample.backend.preferencesRepository, 'save')
      .mockImplementationOnce(async (profile, prefs) => {
        await gate;
        return originalSave(profile, prefs);
      });
    await user.click(await screen.findByRole('radio', { name: '150%' }));
    const submit = button(t('parents.settings.save'));
    submit.focus();
    await user.keyboard('{Enter}');
    await user.keyboard('{Enter}');
    expect((submit as HTMLButtonElement).disabled).toBe(false);
    expect(submit.getAttribute('aria-disabled')).toBe('true');
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(document.activeElement).toBe(submit);
    expect(save).toHaveBeenCalledTimes(1);
    release();
  });

  it('keeps the focus on Salvar after a failed save', async () => {
    const { user, sample } = setup();
    vi.spyOn(sample.backend.preferencesRepository, 'save').mockResolvedValueOnce(
      fail(appError('NETWORK_ERROR', 'Offline')),
    );
    await user.click(await screen.findByRole('radio', { name: '150%' }));
    const submit = button(t('parents.settings.save'));
    submit.focus();
    await user.keyboard('{Enter}');
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(document.activeElement).toBe(submit);
  });

  it('moves the focus into the form after a save works', async () => {
    const { user } = setup();
    await user.click(await screen.findByRole('radio', { name: '150%' }));
    const submit = button(t('parents.settings.save'));
    submit.focus();
    await user.keyboard('{Enter}');
    await waitFor(() =>
      expect((button(t('parents.settings.save')) as HTMLButtonElement).disabled).toBe(true),
    );
    await waitFor(() =>
      expect(document.activeElement).not.toBe(button(t('parents.settings.save'))),
    );
    expect(document.activeElement).not.toBe(document.body);
    expect(document.activeElement?.closest('form')).toBeTruthy();
  });

  it('sends one save for two presses in the same tick', async () => {
    const { user, sample } = setup();
    const originalSave = sample.backend.preferencesRepository.save;
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const save = vi
      .spyOn(sample.backend.preferencesRepository, 'save')
      .mockImplementationOnce(async (profile, prefs) => {
        await gate;
        return originalSave(profile, prefs);
      });
    await user.click(await screen.findByRole('radio', { name: '150%' }));
    const form = button(t('parents.settings.save')).closest('form');
    if (!form) throw new Error('the save button is outside its form');
    act(() => {
      fireEvent.submit(form);
      fireEvent.submit(form);
    });
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(save).toHaveBeenCalledTimes(1);
    release();
  });

  it('sends one save for a second press while the first one is still running', async () => {
    const { user, sample } = setup();
    const originalSave = sample.backend.preferencesRepository.save;
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const save = vi
      .spyOn(sample.backend.preferencesRepository, 'save')
      .mockImplementationOnce(async (profile, prefs) => {
        await gate;
        return originalSave(profile, prefs);
      });
    await user.click(await screen.findByRole('radio', { name: '150%' }));
    const form = button(t('parents.settings.save')).closest('form');
    if (!form) throw new Error('the save button is outside its form');
    fireEvent.submit(form);
    await new Promise((resolve) => setTimeout(resolve, 0));
    fireEvent.submit(form);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(save).toHaveBeenCalledTimes(1);
    release();
  });

  it('keeps the focus on the end of the quiet hours after a slow save', async () => {
    const { user, sample } = setup();
    const originalSave = sample.backend.preferencesRepository.save;
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    vi.spyOn(sample.backend.preferencesRepository, 'save').mockImplementationOnce(
      async (profile, prefs) => {
        await gate;
        return originalSave(profile, prefs);
      },
    );
    await user.click(await screen.findByRole('switch', { name: t('parents.settings.quietHours') }));
    await user.click(button(t('parents.settings.save')));
    const end = screen.getByLabelText(t('parents.settings.quietEnd'));
    end.focus();
    await new Promise((resolve) => setTimeout(resolve, 50));
    release();
    await waitFor(() =>
      expect(button(t('parents.settings.save')).hasAttribute('aria-disabled')).toBe(false),
    );
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(document.activeElement).toBe(end);
  });

  it('keeps the focus where the person went during a held save', async () => {
    const { user, sample } = setup();
    const originalSave = sample.backend.preferencesRepository.save;
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    vi.spyOn(sample.backend.preferencesRepository, 'save').mockImplementationOnce(
      async (profile, prefs) => {
        await gate;
        return originalSave(profile, prefs);
      },
    );
    await user.click(await screen.findByRole('radio', { name: '150%' }));
    await user.click(button(t('parents.settings.save')));
    const thirty = radio('130%');
    thirty.focus();
    await new Promise((resolve) => setTimeout(resolve, 50));
    release();
    await waitFor(() =>
      expect((button(t('parents.settings.save')) as HTMLButtonElement).disabled).toBe(true),
    );
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(document.activeElement).toBe(thirty);
  });

  it('scrolls to the field it moves to, after a save works with the focus on Salvar', async () => {
    const { user, sample } = setup();
    const originalSave = sample.backend.preferencesRepository.save;
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    vi.spyOn(sample.backend.preferencesRepository, 'save').mockImplementationOnce(
      async (profile, prefs) => {
        await gate;
        return originalSave(profile, prefs);
      },
    );
    await user.click(await screen.findByRole('radio', { name: '150%' }));
    const submit = button(t('parents.settings.save'));
    submit.focus();
    await user.keyboard('{Enter}');
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');
    release();
    await waitFor(() => expect(document.activeElement).not.toBe(submit));
    expect(document.activeElement?.closest('form')).toBeTruthy();
    expect(focus.mock.calls.at(-1)?.[0]).toBeUndefined();
    focus.mockRestore();
  });

  it('moves the focus into the form after Descartar', async () => {
    const { user } = setup();
    await user.click(await screen.findByRole('radio', { name: '150%' }));
    const discard = button(t('parents.settings.discard'));
    discard.focus();
    await user.keyboard('{Enter}');
    await waitFor(() => expect(document.activeElement).not.toBe(discard));
    expect(document.activeElement).not.toBe(document.body);
    expect(document.activeElement?.closest('form')).toBeTruthy();
  });
});

describe('the preview shows the clock and read-aloud choices', () => {
  it('follows the switches before saving', async () => {
    const { user } = setup();
    await chooseProfile(user, 'Lia');
    const preview = await screen.findByTestId('settings-preview');
    expect(within(preview).getByText(t('parents.settings.previewClockShown'))).toBeTruthy();
    expect(within(preview).getByText(t('parents.settings.previewReadAloudOff'))).toBeTruthy();
    expect(within(preview).getByText(t('parents.settings.previewTaskMeta'))).toBeTruthy();
    await user.click(screen.getByRole('switch', { name: t('parents.settings.hideClock') }));
    expect(within(preview).getByText(t('parents.settings.previewClockHidden'))).toBeTruthy();
    expect(within(preview).getByText(t('parents.settings.previewTaskMetaNoClock'))).toBeTruthy();
    expect(within(preview).queryByText(t('parents.settings.previewTaskMeta'))).toBeNull();
    await user.click(screen.getByRole('switch', { name: t('parents.settings.readAloud') }));
    expect(within(preview).getByText(t('parents.settings.previewReadAloudOn'))).toBeTruthy();
  });
});

describe('what the guardian can change', () => {
  it('hides the default task support from the guardian own profile, which has no tasks', async () => {
    const { user, sample } = setup();
    await screen.findByRole('radio', { name: '100%' });
    expect(screen.queryByRole('combobox', { name: t('parents.settings.support') })).toBeNull();
    await chooseProfile(user, 'Lia');
    expect(
      await screen.findByRole('combobox', { name: t('parents.settings.support') }),
    ).toBeTruthy();
    expect(sample.children.lia).toBeTruthy();
  });
});

describe('the look leaves with the account', () => {
  it('goes back to the defaults when the account signs out on this device', async () => {
    const { backend } = guardianBackend();
    backend.preferences.set(`GUARDIAN:${backend.guardianId}`, darkSaved);
    const view = renderApp(
      <>
        <LookFollowsSession />
        <OwnPreferencesSync guardianId={backend.guardianId} />
      </>,
      { backend },
    );
    await waitFor(() => expect(htmlAttribute('data-theme')).toBe('dark'));
    await waitFor(() => expect(decodedCookie()).toContain('"theme":"dark"'));
    backend.currentUserId = undefined;
    await view.queryClient.invalidateQueries({ queryKey: queryKeys.session });
    await waitFor(() => expect(htmlAttribute('data-theme')).toBe('light'));
    expect(decodedCookie()).not.toContain('"theme":"dark"');
  });
});

describe('the sign-out mark after a refused deletion', () => {
  it('does not mark a sign-out, and the PIN leaves the cache', async () => {
    const sample = guardianBackend();
    function Probe() {
      const deleteFamily = useDeleteFamily();
      const marked = useSignedOutByChoice();
      return (
        <button
          type="button"
          onClick={() => deleteFamily.mutateAsync({ pin: '0000' }).catch(() => undefined)}
        >
          {marked ? 'marcado' : 'livre'}
        </button>
      );
    }
    const view = renderApp(<Probe />, { backend: sample.backend });
    await view.user.click(screen.getByRole('button'));
    await waitFor(() =>
      expect(
        view.queryClient
          .getMutationCache()
          .getAll()
          .some((mutation) => mutation.state.status === 'error'),
      ).toBe(true),
    );
    expect(screen.getByRole('button').textContent).toBe('livre');
    view.unmount();
    await waitFor(() =>
      expect(
        view.queryClient
          .getMutationCache()
          .getAll()
          .filter(
            (mutation) =>
              JSON.stringify(mutation.options.mutationKey) === JSON.stringify(SIGN_OUT_KEY),
          ),
      ).toHaveLength(0),
    );
  });
});

describe('deleting the family behind the session gate', () => {
  it('lands on the sign in page with no return path', async () => {
    const sample = guardianBackend();
    const { backend } = sample;
    const view = renderApp(
      <SessionGate>
        <RealtimeFor familyId={backend.familyId} />
        <OwnPreferencesSync guardianId={backend.guardianId} />
        <SettingsScreen />
      </SessionGate>,
      { backend, path: '/configuracoes' },
    );
    await view.user.click(
      await screen.findByRole('button', { name: t('parents.settings.deleteFamily') }),
    );
    const dialog = await screen.findByRole('dialog');
    await view.user.type(within(dialog).getByLabelText(t('parents.settings.deletePin')), '1234');
    await view.user.type(
      within(dialog).getByLabelText(t('parents.settings.deleteConfirmLabel')),
      'EXCLUIR',
    );
    await view.user.click(
      within(dialog).getByRole('button', { name: t('parents.settings.deleteAction') }),
    );
    await waitFor(() => expect(view.router.path).toBe('/entrar'));
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(view.router.path).toBe('/entrar');
  });
});

/** Opens the deletion, types the PIN and the word, and presses the action. */
async function startDeletion(user: UserEvent) {
  await user.click(await screen.findByRole('button', { name: t('parents.settings.deleteFamily') }));
  const dialog = await screen.findByRole('dialog');
  await user.type(within(dialog).getByLabelText(t('parents.settings.deletePin')), '1234');
  await user.type(
    within(dialog).getByLabelText(t('parents.settings.deleteConfirmLabel')),
    'EXCLUIR',
  );
  await user.click(
    within(dialog).getByRole('button', { name: t('parents.settings.deleteAction') }),
  );
  return dialog;
}

describe('deleting the family cannot be taken back', () => {
  it('ignores cancel, the close button and Escape while the deletion runs', async () => {
    const { user, sample } = setup();
    vi.spyOn(sample.backend.account, 'deleteFamily').mockImplementation(
      () => new Promise(() => {}),
    );
    await startDeletion(user);
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: t('common.actions.cancel') }).getAttribute('disabled'),
      ).not.toBeNull(),
    );
    await user.keyboard('{Escape}');
    await user.click(screen.getByRole('button', { name: t('common.actions.close') }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByRole('status').textContent).toContain(t('parents.settings.deleteRunning'));
  });

  it('keeps the dialog and the family when the deletion is refused and the family is still there', async () => {
    const { user, sample, router } = setup();
    vi.spyOn(sample.backend.account, 'deleteFamily').mockResolvedValueOnce(
      fail(appError('NETWORK_ERROR', 'Offline')),
    );
    const dialog = await startDeletion(user);
    // The server may still be deleting: the screen says so instead of offering a plain retry.
    expect(await within(dialog).findByText(t('errors.DELETE_RESULT_UNKNOWN'))).toBeTruthy();
    expect(sample.backend.children.size).toBeGreaterThan(0);
    expect(router.path).toBe('/configuracoes');
  });

  it('ends at the sign in page when the answer is lost but the family is already gone', async () => {
    const sample = guardianBackend();
    const original = sample.backend.account.deleteFamily;
    vi.spyOn(sample.backend.account, 'deleteFamily').mockImplementationOnce(async (pin) => {
      await original(pin);
      return fail(appError('NETWORK_ERROR', 'The answer was lost'));
    });
    const view = renderApp(
      <SessionGate>
        <RealtimeFor familyId={sample.backend.familyId} />
        <OwnPreferencesSync guardianId={sample.backend.guardianId} />
        <SettingsScreen />
      </SessionGate>,
      { backend: sample.backend, path: '/configuracoes' },
    );
    await startDeletion(view.user);
    await waitFor(() => expect(view.router.path).toBe('/entrar'));
  });

  it('says the result is unknown when the answer is lost and the check fails too', async () => {
    const sample = guardianBackend();
    const original = sample.backend.auth.currentUser;
    let answerLost = false;
    vi.spyOn(sample.backend.account, 'deleteFamily').mockImplementationOnce(async () => {
      answerLost = true;
      return fail(appError('NETWORK_ERROR', 'The answer was lost'));
    });
    vi.spyOn(sample.backend.auth, 'currentUser').mockImplementation(async () =>
      answerLost ? fail(appError('NETWORK_ERROR', 'Offline')) : original(),
    );
    const view = renderApp(<SettingsScreen />, { backend: sample.backend, path: '/configuracoes' });
    const dialog = await startDeletion(view.user);
    expect(await within(dialog).findByText(t('errors.DELETE_RESULT_UNKNOWN'))).toBeTruthy();
    expect(view.router.path).toBe('/configuracoes');
  });

  it('does not keep the PIN in the mutation after a refusal', async () => {
    const { user, sample, queryClient } = setup();
    vi.spyOn(sample.backend.account, 'deleteFamily').mockResolvedValueOnce(
      fail(appError('INVALID_PIN', 'The PIN does not match')),
    );
    await startDeletion(user);
    await waitFor(() =>
      expect(
        queryClient
          .getMutationCache()
          .getAll()
          .some((mutation) => mutation.state.status === 'error'),
      ).toBe(true),
    );
    const mutations = queryClient
      .getMutationCache()
      .getAll()
      .filter(
        (mutation) => JSON.stringify(mutation.options.mutationKey) === JSON.stringify(SIGN_OUT_KEY),
      );
    expect(mutations.length).toBeGreaterThan(0);
    for (const mutation of mutations) expect(mutation.state.variables).toBeUndefined();
  });

  it('does not sign out, nor claim the deletion, when the check finds another account', async () => {
    const sample = guardianBackend();
    const { backend } = sample;
    backend.users.set('outra-conta', {
      id: 'outra-conta',
      email: 'outra@exemplo.test',
      isAnonymous: false,
    } as never);
    const original = backend.account.deleteFamily;
    vi.spyOn(backend.account, 'deleteFamily').mockImplementationOnce(async (pin) => {
      await original(pin);
      backend.currentUserId = 'outra-conta';
      return fail(appError('NETWORK_ERROR', 'The answer was lost'));
    });
    const view = renderApp(<SettingsScreen />, { backend, path: '/configuracoes' });
    const dialog = await startDeletion(view.user);
    expect(await within(dialog).findByText(t('errors.DELETE_RESULT_UNKNOWN'))).toBeTruthy();
    expect(backend.currentUserId).toBe('outra-conta');
    expect(view.router.path).toBe('/configuracoes');
  });

  it('leaves this device when the server call fails, because auth-js already removed the session', async () => {
    const sample = guardianBackend();
    const { backend } = sample;
    const original = backend.account.deleteFamily;
    vi.spyOn(backend.account, 'deleteFamily').mockImplementationOnce(async (pin) => {
      await original(pin);
      return fail(appError('NETWORK_ERROR', 'The answer was lost'));
    });
    // auth-js removes the local session before the request to the server, so a failed call still leaves the device signed out.
    const signOut = vi.spyOn(backend.auth, 'signOut').mockImplementationOnce(async () => {
      backend.currentUserId = undefined;
      return fail(appError('NETWORK_ERROR', 'Offline'));
    });
    await backend.recovery.set('recovering-user');
    backend.cachedPreferences.set('CHILD:child-1', { theme: 'dark' } as never);
    const view = renderApp(
      <SessionGate>
        <OwnPreferencesSync guardianId={backend.guardianId} />
        <SettingsScreen />
      </SessionGate>,
      { backend, path: '/configuracoes' },
    );
    await startDeletion(view.user);
    await waitFor(() => expect(view.router.path).toBe('/entrar'));
    expect(signOut).toHaveBeenCalledWith({ localOnly: true });
    expect(await backend.recovery.get()).toBeUndefined();
    expect(backend.cachedPreferences.size).toBe(0);
  });

  it('says the logins of the guardians are kept', async () => {
    const { user } = setup();
    const dialog = await startDeletion(user);
    expect(within(dialog).getByText(t('parents.settings.deleteKeepsLogins'))).toBeTruthy();
  });
});

describe('a pending leave does not follow the account', () => {
  it('drops the pending discard when the account changes', async () => {
    const { user, sample, queryClient } = setup();
    await user.click(await screen.findByRole('radio', { name: '150%' }));
    await chooseProfile(user, 'Lia');
    expect(await screen.findByRole('dialog')).toBeTruthy();
    sample.backend.currentUserId = undefined;
    await queryClient.invalidateQueries({ queryKey: queryKeys.session });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});

describe('a pending discard after the same account comes back', () => {
  it('does not show the discard again when the same account signs in again', async () => {
    const { user, sample, queryClient } = setup();
    const userId = sample.backend.currentUserId;
    await user.click(await screen.findByRole('radio', { name: '150%' }));
    await chooseProfile(user, 'Lia');
    expect(await screen.findByRole('dialog')).toBeTruthy();
    sample.backend.currentUserId = undefined;
    await queryClient.invalidateQueries({ queryKey: queryKeys.session });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    sample.backend.currentUserId = userId;
    await queryClient.invalidateQueries({ queryKey: queryKeys.session });
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('a failed save and the draft', () => {
  it('lets a remote save reach the form after an edit made during a failed save matched the saved values', async () => {
    const sample = guardianBackend();
    const { backend } = sample;
    const view = renderApp(
      <>
        <RealtimeFor familyId={backend.familyId} />
        <SettingsScreen />
      </>,
      { backend, path: '/configuracoes' },
    );
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    vi.spyOn(backend.preferencesRepository, 'save').mockImplementationOnce(async () => {
      await gate;
      return fail(appError('NETWORK_ERROR', 'Offline'));
    });
    await view.user.click(await screen.findByRole('radio', { name: '150%' }));
    await view.user.click(button(t('parents.settings.save')));
    await view.user.click(radio('100%'));
    release();
    expect(await screen.findByRole('alert')).toBeTruthy();
    backend.preferences.set(`GUARDIAN:${backend.guardianId}`, { ...darkSaved, fontLevel: 3 });
    emitFamilyEvent(backend, 'preferences');
    expect(await screen.findByRole('radio', { name: '130%', checked: true })).toBeTruthy();
  });
});
