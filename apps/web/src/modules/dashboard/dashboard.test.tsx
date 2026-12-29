// @vitest-environment jsdom
import { createUseCases, type InMemoryBackend, type SampleFamily } from '@app/application/testing';
import { appError } from '@app/application';
import { addDays, fail, startOfWeek } from '@app/domain';
import { t } from '@app/i18n';
import { act, fireEvent, renderHook, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { expectNoAxeViolations, guardianBackend, renderApp } from '@/testing/render';
import { router } from '@/testing/router';
import { useFamilyRealtime } from '@/shared';
import { DayScreen, PanelScreen } from '.';
import { localDay, timeOf, weekRangeLabel } from './view-models/calendar';

const today = localDay(new Date());

function occurrenceOf(backend: InMemoryBackend, taskId: string, childId: string) {
  const found = [...backend.occurrences.values()].find(
    (entry) => entry.taskId === taskId && entry.childId === childId && entry.day === today,
  );
  if (!found) throw new Error('missing occurrence');
  return found;
}

/** The alerts that say something: the page keeps an empty live region of its own. */
const alertsWithText = () =>
  screen.queryAllByRole('alert').filter((node) => (node.textContent ?? '').trim() !== '');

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

/** The card of one total, found by its label. */
const totalOf = (label: string) => screen.getByText(label).closest('div') as HTMLElement;
const findTotal = async (label: string) =>
  (await screen.findByText(label)).closest('div') as HTMLElement;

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

    const onMyWay = await screen.findByRole('button', {
      name: t('parents.panel.onMyWayFor', { task: 'Lição de casa', name: 'Theo' }),
    });
    await view.user.click(onMyWay);
    expect(await screen.findByText(t('parents.panel.helpAnswered', { name: 'Theo' }))).toBeTruthy();

    await view.user.click(
      screen.getByRole('button', {
        name: t('parents.panel.resolvedFor', { task: 'Lição de casa', name: 'Theo' }),
      }),
    );
    await waitFor(() =>
      expect(
        screen.queryByRole('button', {
          name: t('parents.panel.resolvedFor', { task: 'Lição de casa', name: 'Theo' }),
        }),
      ).toBeNull(),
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
    expect(await screen.findByRole('link', { name: /a confirmação/ })).toBeTruthy();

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

  it('shows dashes, not zeros, while the totals are loading', async () => {
    const { backend } = familyWithProgress();
    const occurrences = backend.weeklyPanel.occurrences;
    backend.weeklyPanel.occurrences = () => new Promise(() => undefined);
    renderApp(<PanelScreen />, { backend, path: '/painel' });
    const done = await findTotal(t('parents.panel.totalDoneThisWeek'));
    expect(within(done).getByText('–')).toBeTruthy();
    backend.weeklyPanel.occurrences = occurrences;
  });

  it('retries the weeks that could not be loaded, and does not show zero for them', async () => {
    const { backend } = familyWithProgress();
    const occurrences = backend.weeklyPanel.occurrences;
    backend.weeklyPanel.occurrences = async () => fail(appError('NETWORK_ERROR', 'offline'));
    const view = renderApp(<PanelScreen />, { backend, path: '/painel' });
    expect((await screen.findAllByText(t('errors.NETWORK_ERROR'))).length).toBeGreaterThan(0);
    const done = totalOf(t('parents.panel.totalDoneThisWeek'));
    expect(within(done).getByText('–')).toBeTruthy();
    backend.weeklyPanel.occurrences = occurrences;
    const [retry] = await screen.findAllByRole('button', { name: t('common.actions.tryAgain') });
    await view.user.click(retry!);
    expect(await screen.findByRole('region', { name: 'Semana de Lia' })).toBeTruthy();
  });

  it('labels the totals for the week in view, not for today', async () => {
    const { backend } = familyWithProgress();
    const view = renderApp(<PanelScreen />, { backend, path: '/painel' });
    await screen.findByRole('region', { name: 'Semana de Lia' });
    await view.user.click(screen.getByRole('button', { name: t('parents.panel.previousWeek') }));
    expect(await screen.findByText(/Feitas: na semana de/)).toBeTruthy();
    expect(screen.queryByText(t('parents.panel.totalPendingToday'))).toBeNull();
  });

  it('says how many tasks are done in the singular when there is one', async () => {
    const { backend } = familyWithProgress();
    renderApp(<PanelScreen />, { backend, path: '/painel' });
    expect(await screen.findByText(/1 feita · 1 aguardando/)).toBeTruthy();
  });

  it('names the task and the child in the help buttons, and keeps the focus on the answer', async () => {
    const { backend, tasks, children } = familyWithProgress();
    const useCases = createUseCases(backend);
    backend.activeChildId = children.theo;
    setStatus(backend, tasks.homework, children.theo, 'PENDING');
    await useCases.help.requestHelp.execute({
      occurrenceId: occurrenceOf(backend, tasks.homework, children.theo).id,
    });
    const view = renderApp(<PanelScreen />, { backend, path: '/painel' });
    const onMyWay = await screen.findByRole('button', {
      name: t('parents.panel.onMyWayFor', { task: 'Lição de casa', name: 'Theo' }),
    });
    expect(onMyWay).toBeTruthy();
    await view.user.click(
      screen.getByRole('button', {
        name: t('parents.panel.resolvedFor', { task: 'Lição de casa', name: 'Theo' }),
      }),
    );
    const answer = await screen.findByText(t('parents.panel.helpResolved'));
    expect(document.activeElement).toBe(answer);
  });

  it('shows only the waiting total in simple mode', async () => {
    const { backend } = familyWithProgress();
    renderApp(<PanelScreen />, { backend, path: '/painel', complexity: 'simple' });
    await screen.findByRole('region', { name: 'Semana de Lia' });
    expect(screen.getAllByText(t('parents.panel.totalWaiting')).length).toBeGreaterThan(0);
    expect(screen.queryByText(t('parents.panel.totalHelp'))).toBeNull();
    expect(screen.queryByText(t('parents.panel.totalDoneThisWeek'))).toBeNull();
  });

  it('shows the queue failure with a retry instead of a count', async () => {
    const { backend } = familyWithProgress();
    const queue = backend.confirmations.queue;
    backend.confirmations.queue = async () => fail(appError('NETWORK_ERROR', 'offline'));
    const view = renderApp(<PanelScreen />, { backend, path: '/painel' });
    expect(await screen.findByText(t('errors.NETWORK_ERROR'))).toBeTruthy();
    backend.confirmations.queue = queue;
    await view.user.click(screen.getByRole('button', { name: t('common.actions.tryAgain') }));
    await waitFor(() => expect(screen.queryByText(t('errors.NETWORK_ERROR'))).toBeNull());
  });

  it('links to the review only when something waits', async () => {
    const { backend } = guardianBackend();
    renderApp(<PanelScreen />, { backend, path: '/painel' });
    await screen.findByRole('region', { name: 'Semana de Lia' });
    expect(screen.queryByRole('link', { name: new RegExp(t('parents.panel.review')) })).toBeNull();
  });

  it('moves today to the next day when the clock passes midnight', async () => {
    const { backend } = familyWithProgress();
    const beforeMidnight = new Date();
    beforeMidnight.setHours(23, 59, 30, 0);
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
    vi.setSystemTime(beforeMidnight);
    try {
      renderApp(<PanelScreen />, { backend, path: '/painel' });
      await screen.findByRole('region', { name: 'Semana de Lia' });
      const todayBefore = document.querySelector('[aria-current="date"]');
      expect(todayBefore).not.toBeNull();
      act(() => {
        vi.advanceTimersByTime(60_000);
      });
      expect(document.querySelector('[aria-current="date"]')).not.toBe(todayBefore);
    } finally {
      vi.useRealTimers();
    }
  });

  it('follows the turn of the week when the week on screen was the current one', async () => {
    const { backend } = familyWithProgress();
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
    vi.setSystemTime(new Date(2030, 0, 5, 23, 59, 30));
    try {
      renderApp(<PanelScreen />, { backend, path: '/painel' });
      await screen.findByRole('region', { name: 'Semana de Lia' });
      expect(screen.getByText('30 dez a 5 jan')).toBeTruthy();
      act(() => {
        vi.advanceTimersByTime(60_000);
      });
      expect(screen.getByText('6 jan a 12 jan')).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });

  it('stays on the week the person chose when the turn of the week comes', async () => {
    const { backend } = familyWithProgress();
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
    vi.setSystemTime(new Date(2030, 0, 5, 23, 59, 30));
    try {
      renderApp(<PanelScreen />, { backend, path: '/painel' });
      await screen.findByRole('region', { name: 'Semana de Lia' });
      fireEvent.click(screen.getByRole('button', { name: t('parents.panel.nextWeek') }));
      expect(screen.getByText('6 jan a 12 jan')).toBeTruthy();
      act(() => {
        vi.advanceTimersByTime(60_000);
      });
      expect(screen.getByText('6 jan a 12 jan')).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });

  it('offers one retry for a help list that cannot be loaded', async () => {
    const { backend } = familyWithProgress();
    backend.help.listActive = async () => fail(appError('NETWORK_ERROR', 'offline'));
    renderApp(<PanelScreen />, { backend, path: '/painel' });
    await screen.findByText(t('errors.NETWORK_ERROR'));
    expect(screen.getAllByRole('button', { name: t('common.actions.tryAgain') })).toHaveLength(1);
  });

  it('reads the help requests again when an answer fails', async () => {
    const { backend, tasks, children } = familyWithProgress();
    backend.activeChildId = children.theo;
    setStatus(backend, tasks.homework, children.theo, 'PENDING');
    await createUseCases(backend).help.requestHelp.execute({
      occurrenceId: occurrenceOf(backend, tasks.homework, children.theo).id,
    });
    const listActive = backend.help.listActive;
    let reads = 0;
    backend.help.listActive = async () => {
      reads += 1;
      return listActive();
    };
    backend.help.answer = async () => fail(appError('NETWORK_ERROR', 'offline'));
    const view = renderApp(<PanelScreen />, { backend, path: '/painel' });
    const onMyWay = await screen.findByRole('button', {
      name: t('parents.panel.onMyWayFor', { task: 'Lição de casa', name: 'Theo' }),
    });
    const readsBefore = reads;
    await view.user.click(onMyWay);
    await screen.findByRole('alert');
    await waitFor(() => expect(reads).toBeGreaterThan(readsBefore));
  });

  it('keeps the week in the URL, so going back from a day returns to it', async () => {
    const { backend } = familyWithProgress();
    renderApp(<PanelScreen />, { backend, path: '/painel' });
    await screen.findByRole('region', { name: 'Semana de Lia' });
    fireEvent.click(screen.getByRole('button', { name: t('parents.panel.nextWeek') }));
    expect(router.path).toMatch(/semana=\d{4}-\d{2}-\d{2}/);
  });

  describe('the week in the URL', () => {
    const currentWeekLabel = () => {
      const start = startOfWeek(localDay(new Date()));
      return weekRangeLabel(start, addDays(start, 6));
    };

    it.each([
      ['an impossible month', '2030-13-01'],
      ['a month and day of zero', '2030-00-00'],
      ['a year at the end of the range', '9999-12-31'],
      ['plain text', 'amanha'],
      ['an empty value', ''],
    ])('shows the current week for %s', async (_, value) => {
      const { backend } = familyWithProgress();
      renderApp(<PanelScreen />, { backend, path: `/painel?semana=${value}` });
      await screen.findByRole('region', { name: 'Semana de Lia' });
      expect(screen.getByText(currentWeekLabel())).toBeTruthy();
    });

    it('shows the current week when the parameter is repeated', async () => {
      const { backend } = familyWithProgress();
      renderApp(<PanelScreen />, {
        backend,
        path: '/painel?semana=2030-01-09&semana=2030-01-16',
      });
      await screen.findByRole('region', { name: 'Semana de Lia' });
      expect(screen.getByText(currentWeekLabel())).toBeTruthy();
    });

    it('shows the Sunday-to-Saturday week of a day in the middle of it', async () => {
      const { backend } = familyWithProgress();
      renderApp(<PanelScreen />, { backend, path: '/painel?semana=2030-01-09' });
      await screen.findByRole('region', { name: 'Semana de Lia' });
      expect(screen.getByText('6 jan a 12 jan')).toBeTruthy();
      expect(screen.getByRole('link', { name: /Ver o dia dom 6, Lia/ })).toBeTruthy();
      expect(screen.getByRole('link', { name: /Ver o dia sáb 12, Lia/ })).toBeTruthy();
    });
  });

  it('moves the focus to the error when answering a help request fails', async () => {
    const { backend, tasks, children } = familyWithProgress();
    backend.activeChildId = children.theo;
    setStatus(backend, tasks.homework, children.theo, 'PENDING');
    await createUseCases(backend).help.requestHelp.execute({
      occurrenceId: occurrenceOf(backend, tasks.homework, children.theo).id,
    });
    backend.help.answer = async () => fail(appError('NETWORK_ERROR', 'offline'));
    const view = renderApp(<PanelScreen />, { backend, path: '/painel' });
    await view.user.click(
      await screen.findByRole('button', {
        name: t('parents.panel.onMyWayFor', { task: 'Lição de casa', name: 'Theo' }),
      }),
    );
    const error = await screen.findByRole('alert');
    expect(error.textContent).toContain(t('errors.NETWORK_ERROR'));
    expect(document.activeElement).toBe(error);
  });

  it('keeps the focus on a help answer while it runs, sends it once, and keeps the focus after it fails', async () => {
    const { backend, tasks, children } = familyWithProgress();
    backend.activeChildId = children.theo;
    setStatus(backend, tasks.homework, children.theo, 'PENDING');
    await createUseCases(backend).help.requestHelp.execute({
      occurrenceId: occurrenceOf(backend, tasks.homework, children.theo).id,
    });
    let calls = 0;
    let release = () => undefined as void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    backend.help.answer = async () => {
      calls += 1;
      await gate;
      return fail(appError('NETWORK_ERROR', 'offline'));
    };
    const view = renderApp(<PanelScreen />, { backend, path: '/painel' });
    const onMyWay = await screen.findByRole('button', {
      name: t('parents.panel.onMyWayFor', { task: 'Lição de casa', name: 'Theo' }),
    });
    onMyWay.focus();
    await view.user.keyboard('{Enter}');
    await waitFor(() => expect(calls).toBe(1));
    expect(onMyWay.hasAttribute('disabled')).toBe(false);
    expect(document.activeElement).toBe(onMyWay);
    await view.user.keyboard('{Enter}');
    expect(calls).toBe(1);
    release();
    const error = await screen.findByRole('alert');
    expect(document.activeElement).toBe(error);
  });

  it('sends a lost help answer again with the same idempotency key', async () => {
    const { backend, tasks, children } = familyWithProgress();
    backend.activeChildId = children.theo;
    setStatus(backend, tasks.homework, children.theo, 'PENDING');
    await createUseCases(backend).help.requestHelp.execute({
      occurrenceId: occurrenceOf(backend, tasks.homework, children.theo).id,
    });
    const real = backend.help.answer;
    const keys: string[] = [];
    backend.help.answer = async (id, answer, key) => {
      keys.push(key);
      if (keys.length === 1) return fail(appError('NETWORK_ERROR', 'offline'));
      return real(id, answer, key);
    };
    const view = renderApp(<PanelScreen />, { backend, path: '/painel' });
    const name = { task: 'Lição de casa', name: 'Theo' };
    await view.user.click(
      await screen.findByRole('button', { name: t('parents.panel.onMyWayFor', name) }),
    );
    await screen.findByRole('alert');
    await view.user.click(
      screen.getByRole('button', { name: t('parents.panel.onMyWayFor', name) }),
    );
    await waitFor(() => expect(keys).toHaveLength(2));
    expect(keys[1]).toBe(keys[0]);
  });

  it('sends a help answer again with a new idempotency key after a known refusal', async () => {
    const { backend, tasks, children } = familyWithProgress();
    backend.activeChildId = children.theo;
    setStatus(backend, tasks.homework, children.theo, 'PENDING');
    await createUseCases(backend).help.requestHelp.execute({
      occurrenceId: occurrenceOf(backend, tasks.homework, children.theo).id,
    });
    const real = backend.help.answer;
    const keys: string[] = [];
    backend.help.answer = async (id, answer, key) => {
      keys.push(key);
      if (keys.length === 1) return fail(appError('FORBIDDEN', 'no'));
      return real(id, answer, key);
    };
    const view = renderApp(<PanelScreen />, { backend, path: '/painel' });
    const name = { task: 'Lição de casa', name: 'Theo' };
    await view.user.click(
      await screen.findByRole('button', { name: t('parents.panel.onMyWayFor', name) }),
    );
    await screen.findByRole('alert');
    await view.user.click(
      screen.getByRole('button', { name: t('parents.panel.onMyWayFor', name) }),
    );
    await waitFor(() => expect(keys).toHaveLength(2));
    expect(keys[1]).not.toBe(keys[0]);
  });

  it('invites to add a child when the family has none', async () => {
    const { backend } = guardianBackend();
    backend.children.clear();
    renderApp(<PanelScreen />, { backend, path: '/painel' });
    expect(await screen.findByText(t('parents.children.empty'))).toBeTruthy();
  });
});

describe('keyboard focus stays where the person is', () => {
  it('keeps the focus on the child chip after picking another child', async () => {
    const { backend, children } = familyWithProgress();
    const view = renderApp(<DayScreen day={today} childId={children.lia} />, {
      backend,
      path: '/painel',
    });
    const group = await screen.findByRole('group', { name: t('parents.day.childGroup') });
    const theo = within(group).getByRole('button', { name: 'Theo' });
    theo.focus();
    await view.user.keyboard('{Enter}');
    await waitFor(() =>
      expect(
        within(screen.getByRole('group', { name: t('parents.day.childGroup') }))
          .getByRole('button', { name: 'Theo' })
          .getAttribute('aria-pressed'),
      ).toBe('true'),
    );
    expect(document.activeElement).toBe(theo);
  });

  it('moves the focus to Previous period when a press disables Next period', async () => {
    const { backend, children } = familyWithProgress();
    const view = renderApp(<DayScreen day={today} childId={children.lia} />, {
      backend,
      path: '/painel',
      complexity: 'simple',
    });
    const next = await screen.findByRole('button', { name: t('parents.day.nextPeriod') });
    next.focus();
    await view.user.keyboard('{Enter}');
    await view.user.keyboard('{Enter}');
    const previous = screen.getByRole('button', { name: t('parents.day.prevPeriod') });
    await waitFor(() => expect(document.activeElement).toBe(previous));
  });

  it('moves the focus to Previous week when "This week" leaves the screen', async () => {
    const { backend } = familyWithProgress();
    const view = renderApp(<PanelScreen />, { backend, path: '/painel?semana=2030-01-09' });
    const thisWeek = await screen.findByRole('button', { name: t('parents.panel.thisWeek') });
    thisWeek.focus();
    await view.user.keyboard('{Enter}');
    const previousWeek = screen.getByRole('button', { name: t('parents.panel.previousWeek') });
    await waitFor(() => expect(document.activeElement).toBe(previousWeek));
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
    expect(
      screen.getByRole('link', { name: t('parents.day.nextDay') }).getAttribute('href'),
    ).toContain(`crianca=${children.lia}`);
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

  it('keeps each failed help answer on its own request until that request is answered', async () => {
    const { backend, tasks, children } = familyWithProgress();
    backend.activeChildId = children.theo;
    setStatus(backend, tasks.homework, children.theo, 'PENDING');
    setStatus(backend, tasks.homework, children.lia, 'PENDING');
    const useCases = createUseCases(backend);
    await useCases.help.requestHelp.execute({
      occurrenceId: occurrenceOf(backend, tasks.homework, children.theo).id,
    });
    backend.activeChildId = children.lia;
    await useCases.help.requestHelp.execute({
      occurrenceId: occurrenceOf(backend, tasks.homework, children.lia).id,
    });
    backend.activeChildId = children.theo;
    const real = backend.help.answer;
    let calls = 0;
    backend.help.answer = async (id, answer, key) => {
      calls += 1;
      if (calls <= 2) return fail(appError('NETWORK_ERROR', 'offline'));
      return real(id, answer, key);
    };
    const view = renderApp(<PanelScreen />, { backend, path: '/painel' });
    const onMyWayFor = (name: string) =>
      screen.getByRole('button', {
        name: t('parents.panel.onMyWayFor', { task: 'Lição de casa', name }),
      });
    await view.user.click(
      await screen.findByRole('button', {
        name: t('parents.panel.onMyWayFor', { task: 'Lição de casa', name: 'Theo' }),
      }),
    );
    await view.user.click(onMyWayFor('Lia'));
    await waitFor(() => expect(alertsWithText()).toHaveLength(2));
    await view.user.click(onMyWayFor('Lia'));
    await screen.findByText(t('parents.panel.helpAnswered', { name: 'Lia' }));
    const [remaining] = alertsWithText();
    expect(alertsWithText()).toHaveLength(1);
    expect(remaining?.closest('li')?.textContent).toContain('Theo');
    expect(remaining?.textContent).toContain(t('errors.NETWORK_ERROR'));
  });

  it('drops the failure of a help request that leaves the list', async () => {
    const { backend, tasks, children } = familyWithProgress();
    backend.activeChildId = children.theo;
    setStatus(backend, tasks.homework, children.theo, 'PENDING');
    await createUseCases(backend).help.requestHelp.execute({
      occurrenceId: occurrenceOf(backend, tasks.homework, children.theo).id,
    });
    backend.help.answer = async () => fail(appError('NETWORK_ERROR', 'offline'));
    function Realtime() {
      useFamilyRealtime(backend.familyId);
      return null;
    }
    const view = renderApp(
      <>
        <Realtime />
        <PanelScreen />
      </>,
      { backend, path: '/painel' },
    );
    await view.user.click(
      await screen.findByRole('button', {
        name: t('parents.panel.onMyWayFor', { task: 'Lição de casa', name: 'Theo' }),
      }),
    );
    await waitFor(() => expect(alertsWithText()).toHaveLength(1));
    const request = [...backend.helpRequests.values()].find(
      (entry) => entry.childId === children.theo,
    )!;
    backend.helpRequests.set(request.id, { ...request, status: 'RESOLVED' });
    backend.emit({ topic: 'help_request', type: 'UPDATE', recordId: request.id });
    await waitFor(() => expect(alertsWithText()).toHaveLength(0));
  });

  it('shows the school events and the help requests of the day', async () => {
    const { backend, tasks, children } = familyWithProgress();
    const useCases = createUseCases(backend);
    backend.activeChildId = children.theo;
    setStatus(backend, tasks.homework, children.theo, 'PENDING');
    await useCases.help.requestHelp.execute({
      occurrenceId: occurrenceOf(backend, tasks.homework, children.theo).id,
    });
    const listed = await useCases.help.listHelpRequestsByDay.execute({
      childId: children.theo,
      from: today,
      to: today,
    });
    if (!listed.success) throw new Error('the day has no help requests to read');
    const [request] = listed.data;
    renderApp(<DayScreen day={today} childId={children.theo} />, { backend, path: '/painel' });

    expect(
      await screen.findByText(
        t('parents.day.helpAt', { name: 'Theo', time: timeOf(request!.createdAt) }),
        { exact: false },
      ),
    ).toBeTruthy();
    expect(screen.getByText(new RegExp(t('parents.day.helpStatus.OPEN')))).toBeTruthy();
  });

  it('shows the school events of the day', async () => {
    const { backend } = familyWithProgress();
    renderApp(<DayScreen day={backend.dayAfter(2)} childId={[...backend.children.keys()][0]} />, {
      backend,
      path: '/painel',
    });
    expect(await screen.findByText(/Prova de matemática/)).toBeTruthy();
  });

  it('starts the other child at its first period when a child is picked in simple mode', async () => {
    const { backend, children } = familyWithProgress();
    const view = renderApp(<DayScreen day={today} childId={children.lia} />, {
      backend,
      path: '/painel',
      complexity: 'simple',
    });
    const childGroup = () => screen.getByRole('group', { name: t('parents.day.childGroup') });
    await screen.findByText(/^Período 1 de \d+$/);
    // Both days are loaded before the picks, so a pick shows the cached period instead of loading again.
    await view.user.click(within(childGroup()).getByRole('button', { name: 'Theo' }));
    await screen.findByText(/^Período 1 de \d+$/);
    await view.user.click(within(childGroup()).getByRole('button', { name: 'Lia' }));
    await screen.findByText(/^Período 1 de \d+$/);
    await view.user.click(screen.getByRole('button', { name: t('parents.day.nextPeriod') }));
    await screen.findByText(/^Período 2 de \d+$/);
    await view.user.click(within(childGroup()).getByRole('button', { name: 'Theo' }));
    await screen.findByText(/^Período 1 de \d+$/);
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
