// @vitest-environment jsdom
import { createUseCases, type InMemoryBackend, type SampleFamily } from '@app/application/testing';
import { appError } from '@app/application';
import { fail } from '@app/domain';
import { t } from '@app/i18n';
import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { expectNoAxeViolations, guardianBackend, renderApp } from '@/testing/render';
import { useFamilyRealtime } from '@/shared';
import { DayScreen, PanelScreen } from '.';
import { localDay } from './view-models/calendar';

const today = localDay(new Date());

function occurrenceOf(backend: InMemoryBackend, taskId: string, childId: string) {
  const found = [...backend.occurrences.values()].find(
    (entry) => entry.taskId === taskId && entry.childId === childId && entry.day === today,
  );
  if (!found) throw new Error('missing occurrence');
  return found;
}

function setStatus(
  backend: InMemoryBackend,
  taskId: string,
  childId: string,
  status: 'APPROVED' | 'SUBMITTED' | 'NOT_DONE' | 'PENDING',
) {
  const occurrence = occurrenceOf(backend, taskId, childId);
  backend.occurrences.set(occurrence.id, { ...occurrence, status });
}

function familyWithProgress(): SampleFamily {
  const family = guardianBackend();
  const { backend, tasks, children } = family;
  setStatus(backend, tasks.brushTeeth, children.lia, 'APPROVED');
  setStatus(backend, tasks.homework, children.lia, 'SUBMITTED');
  setStatus(backend, tasks.tidyRoom, children.theo, 'NOT_DONE');
  return family;
}

const weekRegion = (name: string) => screen.getByRole('region', { name: `Semana de ${name}` });

describe('panel of the week', () => {
  it('shows each child with done, waiting and not done states, and the waiting total', async () => {
    const { backend } = familyWithProgress();
    const view = renderApp(<PanelScreen />, { backend, path: '/painel' });
    const liaWeek = await waitFor(() => weekRegion('Lia'));
    expect(within(liaWeek).getByRole('rowheader', { name: 'Feitas' })).toBeTruthy();
    expect(within(liaWeek).getByRole('rowheader', { name: 'Aguardando' })).toBeTruthy();
    expect(within(liaWeek).getByRole('rowheader', { name: 'Não feitas' })).toBeTruthy();
    expect(screen.getByText('Revisar').closest('a')?.getAttribute('href')).toBe('/confirmacoes');
    await expectNoAxeViolations(view.container);
  });

  it('answers a help request from the panel and removes it once resolved', async () => {
    const { backend, tasks, children } = familyWithProgress();
    const useCases = createUseCases(backend);
    backend.activeChildId = children.theo;
    setStatus(backend, tasks.homework, children.theo, 'PENDING');
    const opened = await useCases.help.requestHelp.execute({
      occurrenceId: occurrenceOf(backend, tasks.homework, children.theo).id,
    });
    expect(opened.success).toBe(true);
    const view = renderApp(<PanelScreen />, { backend, path: '/painel' });

    const onMyWay = await screen.findByRole('button', { name: t('parents.panel.onMyWay') });
    await view.user.click(onMyWay);
    expect(await screen.findByText(t('parents.panel.helpAnswered', { name: 'Theo' }))).toBeTruthy();

    await view.user.click(screen.getByRole('button', { name: t('parents.panel.resolved') }));
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: t('parents.panel.resolved') })).toBeNull(),
    );
  });

  it('refreshes when a submission arrives while the panel is open', async () => {
    const { backend, tasks, children } = familyWithProgress();
    function Realtime() {
      useFamilyRealtime(backend.familyId);
      return null;
    }
    renderApp(
      <>
        <Realtime />
        <PanelScreen />
      </>,
      { backend, path: '/painel' },
    );
    expect(await screen.findByRole('link', { name: /as 1 confirmações/ })).toBeTruthy();

    setStatus(backend, tasks.tidyRoom, children.lia, 'SUBMITTED');
    backend.emit({ topic: 'occurrence', type: 'UPDATE' });

    expect(await screen.findByRole('link', { name: /as 2 confirmações/ })).toBeTruthy();
  });

  it('shows the school events of the coming days', async () => {
    const { backend } = familyWithProgress();
    renderApp(<PanelScreen />, { backend, path: '/painel' });
    expect(await screen.findByText(/Prova de matemática/)).toBeTruthy();
  });

  it('shows one child at a time in simple mode', async () => {
    const { backend } = familyWithProgress();
    const view = renderApp(<PanelScreen />, { backend, path: '/painel', complexity: 'simple' });
    await screen.findByRole('region', { name: 'Semana de Lia' });
    expect(screen.queryByRole('region', { name: 'Semana de Theo' })).toBeNull();
    await view.user.click(screen.getByRole('button', { name: t('parents.panel.nextChild') }));
    expect(await screen.findByRole('region', { name: 'Semana de Theo' })).toBeTruthy();
  });

  it('offers a retry when the children cannot be loaded', async () => {
    const { backend } = guardianBackend();
    const list = backend.childRepository.list;
    backend.childRepository.list = async () => fail(appError('NETWORK_ERROR', 'offline'));
    const view = renderApp(<PanelScreen />, { backend, path: '/painel' });
    expect(await screen.findByText(t('errors.NETWORK_ERROR'))).toBeTruthy();
    backend.childRepository.list = list;
    await view.user.click(screen.getByRole('button', { name: t('common.actions.tryAgain') }));
    expect(await screen.findByRole('region', { name: 'Semana de Lia' })).toBeTruthy();
  });

  it('invites to add a child when the family has none', async () => {
    const { backend } = guardianBackend();
    backend.children.clear();
    renderApp(<PanelScreen />, { backend, path: '/painel' });
    expect(await screen.findByText(t('parents.children.empty'))).toBeTruthy();
  });
});

describe('day detail', () => {
  it('lists the tasks of a child by period, with their status in words', async () => {
    const { backend, children } = familyWithProgress();
    const view = renderApp(<DayScreen day={today} childId={children.lia} />, {
      backend,
      path: `/painel/${today}`,
    });
    expect(await screen.findByRole('heading', { name: 'Dia de Lia' })).toBeTruthy();
    expect(await screen.findByText(t('parents.day.status.APPROVED'))).toBeTruthy();
    expect(screen.getByText(t('parents.day.status.SUBMITTED'))).toBeTruthy();
    expect(screen.getByRole('link', { name: new RegExp(t('parents.day.openQueue')) })).toBeTruthy();
    await expectNoAxeViolations(view.container);
  });

  it('moves to the previous and the next day of the same child', async () => {
    const { backend, children } = familyWithProgress();
    renderApp(<DayScreen day={today} childId={children.lia} />, { backend, path: '/painel' });
    const previous = await screen.findByRole('link', { name: t('parents.day.prevDay') });
    expect(previous.getAttribute('href')).toContain(`/painel/`);
    expect(previous.getAttribute('href')).toContain(`crianca=${children.lia}`);
    expect(screen.getByRole('link', { name: t('parents.day.nextDay') }).getAttribute('href')).toContain(
      `crianca=${children.lia}`,
    );
  });

  it('switches to the other child of the family', async () => {
    const { backend, children } = familyWithProgress();
    const view = renderApp(<DayScreen day={today} childId={children.lia} />, {
      backend,
      path: '/painel',
    });
    await view.user.click(await screen.findByRole('button', { name: 'Theo' }));
    expect(await screen.findByRole('heading', { name: 'Dia de Theo' })).toBeTruthy();
  });

  it('shows the school events and the help requests of the day', async () => {
    const { backend } = familyWithProgress();
    renderApp(<DayScreen day={backend.dayAfter(2)} childId={[...backend.children.keys()][0]} />, {
      backend,
      path: '/painel',
    });
    expect(await screen.findByText(/Prova de matemática/)).toBeTruthy();
  });

  it('shows one period at a time in simple mode', async () => {
    const { backend, children } = familyWithProgress();
    const view = renderApp(<DayScreen day={today} childId={children.lia} />, {
      backend,
      path: '/painel',
      complexity: 'simple',
    });
    expect(await screen.findByText(`Período 1 de 3`)).toBeTruthy();
    await view.user.click(screen.getByRole('button', { name: t('parents.day.nextPeriod') }));
    expect(screen.getByText(`Período 2 de 3`)).toBeTruthy();
  });
});
