// @vitest-environment jsdom
import { t } from '@app/i18n';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { expectNoAxeViolations, guardianBackend, renderApp } from '@/testing/render';
import { OwnPreferencesSync, SettingsScreen } from '.';

const button = (name: string) => screen.getByRole('button', { name });
const radio = (name: string) => screen.getByRole('radio', { name });
const profileSelect = () => screen.findByRole('combobox', { name: t('parents.settings.profile') });
const htmlAttribute = (name: string) => document.documentElement.getAttribute(name);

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

async function chooseProfile(user: UserEvent, childId: string, name: string) {
  const select = await profileSelect();
  await screen.findByRole('option', { name });
  await user.selectOptions(select, childId);
}

describe('preferences of each profile', () => {
  it('previews a change without saving it, then saves it and applies it to the guardian app', async () => {
    const { user, sample } = setup();
    await screen.findByRole('radiogroup', { name: t('parents.settings.fontLevel') });

    await user.click(radio('130%'));
    expect(screen.getByTestId('settings-preview').getAttribute('data-font-level')).toBe('3');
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
    await chooseProfile(user, `CHILD:${sample.children.lia}`, 'Lia');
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
    await chooseProfile(user, `CHILD:${sample.children.lia}`, 'Lia');

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(t('parents.settings.leaveTitle'))).toBeTruthy();
    await user.click(
      within(dialog).getByRole('button', { name: t('parents.settings.keepEditing') }),
    );
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(((await profileSelect()) as HTMLSelectElement).value).toBe(
      `GUARDIAN:${sample.backend.guardianId}`,
    );

    await chooseProfile(user, `CHILD:${sample.children.lia}`, 'Lia');
    const leaving = await screen.findByRole('dialog');
    await user.click(within(leaving).getByRole('button', { name: t('parents.settings.discard') }));
    expect(((await profileSelect()) as HTMLSelectElement).value).toBe(
      `CHILD:${sample.children.lia}`,
    );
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
