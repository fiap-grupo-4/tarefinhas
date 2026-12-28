// @vitest-environment jsdom
import { appError } from '@app/application';
import { fail } from '@app/domain';
import { t } from '@app/i18n';
import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { queryKeys } from '@/shared';
import { expectNoAxeViolations, guardianBackend, renderApp } from '@/testing/render';
import { AlertsScreen } from '.';

const button = (name: string) => screen.getByRole('button', { name });

function brushingOccurrenceId(sample: ReturnType<typeof guardianBackend>) {
  const occurrence = [...sample.backend.occurrences.values()].find(
    (entry) => entry.taskId === sample.tasks.brushTeeth && entry.childId === sample.children.lia,
  );
  return occurrence?.id ?? '';
}

async function askForHelp(sample: ReturnType<typeof guardianBackend>) {
  sample.backend.activeChildId = sample.children.lia;
  await sample.backend.help.request(brushingOccurrenceId(sample), 'child-help-key');
  sample.backend.activeChildId = undefined;
}

describe('help requests on the alerts screen', () => {
  it('shows an open request, marks it on the way and then resolves it', async () => {
    const sample = guardianBackend();
    await askForHelp(sample);
    const view = renderApp(<AlertsScreen />, { backend: sample.backend, path: '/avisos' });

    expect(
      await screen.findByText(t('parents.help.asked', { name: 'Lia', task: 'Escovar os dentes' })),
    ).toBeTruthy();
    await expectNoAxeViolations(view.container);

    await view.user.click(button(t('parents.help.onMyWay')));
    expect(await screen.findByRole('button', { name: t('parents.help.resolved') })).toBeTruthy();
    expect(screen.queryByRole('button', { name: t('parents.help.onMyWay') })).toBeNull();

    await view.user.click(button(t('parents.help.resolved')));
    expect(await screen.findByText(t('parents.alerts.empty'))).toBeTruthy();
  });

  it('shows a request that arrives after the screen opened, once the family events invalidate it', async () => {
    const sample = guardianBackend();
    const view = renderApp(<AlertsScreen />, { backend: sample.backend, path: '/avisos' });
    expect(await screen.findByText(t('parents.alerts.empty'))).toBeTruthy();

    await askForHelp(sample);
    await view.queryClient.invalidateQueries({ queryKey: queryKeys.alerts });

    expect(
      await screen.findByText(t('parents.help.asked', { name: 'Lia', task: 'Escovar os dentes' })),
    ).toBeTruthy();
  });

  it('retries a failed answer with the same idempotency key', async () => {
    const sample = guardianBackend();
    await askForHelp(sample);
    const answer = vi
      .spyOn(sample.backend.help, 'answer')
      .mockResolvedValueOnce(fail(appError('UNAVAILABLE', 'Offline')));
    const view = renderApp(<AlertsScreen />, { backend: sample.backend, path: '/avisos' });
    await view.user.click(await screen.findByRole('button', { name: t('parents.help.onMyWay') }));
    await waitFor(() => expect(answer).toHaveBeenCalledTimes(1));

    await view.user.click(await screen.findByRole('button', { name: t('parents.help.onMyWay') }));
    await waitFor(() => expect(answer).toHaveBeenCalledTimes(2));
    const [firstKey, secondKey] = answer.mock.calls.map((call) => call[2]);
    expect(secondKey).toBe(firstKey);
  });
});

describe('daily digest time', () => {
  it('offers the full hours and keeps another saved hour selectable', async () => {
    const sample = guardianBackend();
    sample.backend.digestTimes.set(sample.backend.guardianId, '09:00');
    renderApp(<AlertsScreen />, { backend: sample.backend, path: '/avisos' });

    const select = await screen.findByRole('combobox', { name: t('parents.alerts.digestTime') });
    const labels = within(select)
      .getAllByRole('option')
      .map((option) => option.textContent);
    expect(labels).toEqual(['7h', '9h', '12h', '18h', '20h', t('parents.alerts.digestOff')]);
    expect((select as HTMLSelectElement).value).toBe('09:00');
  });

  it('saves the hour the guardian picks, and none turns the digest off', async () => {
    const sample = guardianBackend();
    const view = renderApp(<AlertsScreen />, { backend: sample.backend, path: '/avisos' });
    const select = await screen.findByRole('combobox', { name: t('parents.alerts.digestTime') });

    await view.user.selectOptions(select, '18:00');
    await waitFor(() =>
      expect(sample.backend.digestTimes.get(sample.backend.guardianId)).toBe('18:00'),
    );

    await view.user.selectOptions(select, 'off');
    await waitFor(() =>
      expect(sample.backend.digestTimes.get(sample.backend.guardianId)).toBeNull(),
    );
  });
});

describe('alerts states', () => {
  it('shows the error with a retry, then the list when it works again', async () => {
    const sample = guardianBackend();
    const list = vi
      .spyOn(sample.backend.help, 'listActive')
      .mockResolvedValueOnce(fail(appError('UNAVAILABLE', 'Offline')));
    const view = renderApp(<AlertsScreen />, { backend: sample.backend, path: '/avisos' });

    await view.user.click(
      await screen.findByRole('button', { name: t('common.actions.tryAgain') }),
    );
    expect(await screen.findByText(t('parents.alerts.empty'))).toBeTruthy();
    expect(list).toHaveBeenCalledTimes(2);
  });
});
