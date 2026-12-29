// @vitest-environment jsdom
import { appError } from '@app/application';
import { fail } from '@app/domain';
import { t } from '@app/i18n';
import { act, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useFamilyRealtime } from '@/shared';
import { useAnswerHelpRequest } from './view-models/use-alerts';
import { expectNoAxeViolations, guardianBackend, renderApp } from '@/testing/render';
import { AlertsScreen } from '.';

const button = (name: string) => screen.getByRole('button', { name });

/** jsdom blurs a disabled button about 16 ms later, so a focus check waits past that. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

function heldAnswer(backend: ReturnType<typeof guardianBackend>['backend']) {
  const original = backend.help.answer;
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const answer = vi.spyOn(backend.help, 'answer').mockImplementationOnce(async (...args) => {
    await gate;
    return original.apply(backend.help, args);
  });
  return { answer, release };
}

/** A second open request for the same child, on a copy of the occurrence. */
async function twoOpenRequests(sample: ReturnType<typeof guardianBackend>) {
  await askForHelp(sample);
  const occurrence = [...sample.backend.occurrences.values()].find(
    (entry) => entry.childId === sample.children.lia,
  );
  if (!occurrence) throw new Error('the child has no occurrence');
  const copy = { ...occurrence, id: sample.backend.uuid() };
  sample.backend.occurrences.set(copy.id, copy);
  sample.backend.activeChildId = sample.children.lia;
  await sample.backend.help.request(copy.id, 'child-help-key-2');
  sample.backend.activeChildId = undefined;
}

/** A busy control is still enabled and focusable: only aria-disabled says it is running. */
function expectRunning(control: HTMLElement) {
  expect((control as HTMLButtonElement).disabled).toBe(false);
  expect(control.getAttribute('aria-disabled')).toBe('true');
}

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

function emitFamilyEvent(backend: ReturnType<typeof guardianBackend>['backend'], topic: string) {
  for (const listener of backend.listeners) listener({ topic, type: 'INSERT' } as never);
}

function RealtimeFor({ familyId }: { familyId: string }) {
  useFamilyRealtime(familyId);
  return null;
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

  it('shows a request that arrives after the screen opened, through the family events', async () => {
    const sample = guardianBackend();
    const { backend } = sample;
    renderApp(
      <>
        <RealtimeFor familyId={backend.familyId} />
        <AlertsScreen />
      </>,
      { backend, path: '/avisos' },
    );
    expect(await screen.findByText(t('parents.alerts.empty'))).toBeTruthy();

    await askForHelp(sample);
    emitFamilyEvent(backend, 'help_request');

    expect(
      await screen.findByText(t('parents.help.asked', { name: 'Lia', task: 'Escovar os dentes' })),
    ).toBeTruthy();
  });

  it('retries a failed answer with the same idempotency key', async () => {
    const sample = guardianBackend();
    await askForHelp(sample);
    const answer = vi
      .spyOn(sample.backend.help, 'answer')
      .mockResolvedValueOnce(fail(appError('NETWORK_ERROR', 'Offline')));
    const view = renderApp(<AlertsScreen />, { backend: sample.backend, path: '/avisos' });
    await view.user.click(await screen.findByRole('button', { name: t('parents.help.onMyWay') }));
    await waitFor(() => expect(answer).toHaveBeenCalledTimes(1));

    await view.user.click(await screen.findByRole('button', { name: t('parents.help.onMyWay') }));
    await waitFor(() => expect(answer).toHaveBeenCalledTimes(2));
    const [firstKey, secondKey] = answer.mock.calls.map((call) => call[2]);
    expect(secondKey).toBe(firstKey);
  });
});

describe('a double press before the redraw', () => {
  it('sends one answer when the button is pressed twice in the same tick', async () => {
    const sample = guardianBackend();
    await askForHelp(sample);
    const answer = vi.spyOn(sample.backend.help, 'answer');
    renderApp(<AlertsScreen />, { backend: sample.backend, path: '/avisos' });
    const onMyWay = await screen.findByRole('button', { name: t('parents.help.onMyWay') });
    act(() => {
      onMyWay.click();
      onMyWay.click();
    });
    await waitFor(() => expect(answer).toHaveBeenCalledTimes(1));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(answer).toHaveBeenCalledTimes(1);
  });
});

describe('focus while an answer runs', () => {
  it('keeps the focus on the button while the answer is held, and a second press sends nothing', async () => {
    const sample = guardianBackend();
    await askForHelp(sample);
    const { answer, release } = heldAnswer(sample.backend);
    const view = renderApp(<AlertsScreen />, { backend: sample.backend, path: '/avisos' });
    const onMyWay = await screen.findByRole('button', { name: t('parents.help.onMyWay') });
    onMyWay.focus();
    await view.user.keyboard('{Enter}');
    await view.user.keyboard('{Enter}');
    expectRunning(onMyWay);
    await settle();
    expect(document.activeElement).toBe(onMyWay);
    expect(answer).toHaveBeenCalledTimes(1);
    release();
  });

  it('keeps the focus on the same button after a failed answer', async () => {
    const sample = guardianBackend();
    await askForHelp(sample);
    let fails!: () => void;
    const gate = new Promise<void>((resolve) => {
      fails = resolve;
    });
    vi.spyOn(sample.backend.help, 'answer').mockImplementationOnce(async () => {
      await gate;
      return fail(appError('NETWORK_ERROR', 'Offline'));
    });
    const view = renderApp(<AlertsScreen />, { backend: sample.backend, path: '/avisos' });
    const resolved = await screen.findByRole('button', { name: t('parents.help.resolved') });
    resolved.focus();
    await view.user.keyboard('{Enter}');
    expectRunning(resolved);
    await settle();
    expect(document.activeElement).toBe(resolved);
    fails();
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(document.activeElement).toBe(resolved);
  });

  it('moves the focus to the page heading after a resolved request leaves', async () => {
    const sample = guardianBackend();
    await askForHelp(sample);
    const { answer, release } = heldAnswer(sample.backend);
    const view = renderApp(<AlertsScreen />, { backend: sample.backend, path: '/avisos' });
    const resolved = await screen.findByRole('button', { name: t('parents.help.resolved') });
    resolved.focus();
    await view.user.keyboard('{Enter}');
    expect(answer).toHaveBeenCalledTimes(1);
    expectRunning(resolved);
    await settle();
    release();
    await waitFor(() => expect(document.activeElement?.tagName).toBe('H1'));
  });
});

describe('focus while a notice is marked as read', () => {
  const notice = {
    id: 'n1',
    kind: 'DAILY_DIGEST' as const,
    payload: {},
    createdAt: new Date().toISOString(),
  };

  it('keeps the focus on the button after a failed mark as read', async () => {
    const sample = guardianBackend();
    sample.backend.notifications.push(notice);
    let fails!: () => void;
    const gate = new Promise<void>((resolve) => {
      fails = resolve;
    });
    vi.spyOn(sample.backend.notificationsRepository, 'markRead').mockImplementationOnce(
      async () => {
        await gate;
        return fail(appError('NETWORK_ERROR', 'Offline'));
      },
    );
    const view = renderApp(<AlertsScreen />, { backend: sample.backend, path: '/avisos' });
    const markRead = await screen.findByRole('button', { name: t('parents.alerts.markRead') });
    markRead.focus();
    await view.user.keyboard('{Enter}');
    expectRunning(markRead);
    await settle();
    expect(document.activeElement).toBe(markRead);
    fails();
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(document.activeElement).toBe(markRead);
  });

  it('moves the focus to the page heading after the mark as read works', async () => {
    const sample = guardianBackend();
    sample.backend.notifications.push(notice);
    const original = sample.backend.notificationsRepository.markRead;
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    vi.spyOn(sample.backend.notificationsRepository, 'markRead').mockImplementationOnce(
      async (...args) => {
        await gate;
        return original.apply(sample.backend.notificationsRepository, args);
      },
    );
    const view = renderApp(<AlertsScreen />, { backend: sample.backend, path: '/avisos' });
    const markRead = await screen.findByRole('button', { name: t('parents.alerts.markRead') });
    markRead.focus();
    await view.user.keyboard('{Enter}');
    expectRunning(markRead);
    await settle();
    release();
    await waitFor(() => expect(document.activeElement?.tagName).toBe('H1'));
  });
});

describe('two requests at once', () => {
  it('releases each request on its own when both are answered in the same tick', async () => {
    const sample = guardianBackend();
    await twoOpenRequests(sample);
    const answer = vi
      .spyOn(sample.backend.help, 'answer')
      .mockResolvedValue(fail(appError('NETWORK_ERROR', 'Offline')));
    const view = renderApp(<AlertsScreen />, { backend: sample.backend, path: '/avisos' });
    const [first, second] = (await screen.findAllByRole('button', {
      name: t('parents.help.resolved'),
    })) as [HTMLButtonElement, HTMLButtonElement];
    act(() => {
      (first as HTMLButtonElement).click();
      (second as HTMLButtonElement).click();
    });
    await waitFor(() => expect(answer).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(first.getAttribute('aria-disabled')).toBeNull());
    await view.user.click(first);
    await waitFor(() => expect(answer).toHaveBeenCalledTimes(3));
  });

  it('marks only the answered request as running', async () => {
    const sample = guardianBackend();
    await twoOpenRequests(sample);
    const { answer, release } = heldAnswer(sample.backend);
    const view = renderApp(<AlertsScreen />, { backend: sample.backend, path: '/avisos' });
    const [first, second] = (await screen.findAllByRole('button', {
      name: t('parents.help.resolved'),
    })) as [HTMLButtonElement, HTMLButtonElement];
    first.focus();
    await view.user.keyboard('{Enter}');
    expectRunning(first);
    expect(second.getAttribute('aria-disabled')).toBeNull();
    expect((second as HTMLButtonElement).disabled).toBe(false);
    await view.user.click(second);
    expect(answer).toHaveBeenCalledTimes(2);
    release();
  });
});

describe('focus that somebody else took', () => {
  it('does not move the focus from the control the person went to, and does not scroll', async () => {
    const sample = guardianBackend();
    await askForHelp(sample);
    const { release } = heldAnswer(sample.backend);
    const view = renderApp(<AlertsScreen />, { backend: sample.backend, path: '/avisos' });
    const resolved = await screen.findByRole('button', { name: t('parents.help.resolved') });
    resolved.focus();
    await view.user.keyboard('{Enter}');
    const sevenHours = screen.getByRole('radio', { name: '7h' });
    sevenHours.focus();
    await settle();
    release();
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: t('parents.help.resolved') })).toBeNull(),
    );
    expect(document.activeElement).toBe(sevenHours);
  });

  it('moves the focus to the heading and scrolls to it when nobody took it', async () => {
    const sample = guardianBackend();
    await askForHelp(sample);
    const { release } = heldAnswer(sample.backend);
    const view = renderApp(<AlertsScreen />, { backend: sample.backend, path: '/avisos' });
    const resolved = await screen.findByRole('button', { name: t('parents.help.resolved') });
    resolved.focus();
    await view.user.keyboard('{Enter}');
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');
    await settle();
    release();
    await waitFor(() => expect(document.activeElement?.tagName).toBe('H1'));
    expect(focus.mock.calls.at(-1)?.[0]).toBeUndefined();
    focus.mockRestore();
  });
});

describe('two presses in the same tick on a notice', () => {
  it('sends one mark as read', async () => {
    const sample = guardianBackend();
    sample.backend.notifications.push({
      id: 'n2',
      kind: 'DAILY_DIGEST',
      payload: {},
      createdAt: new Date().toISOString(),
    });
    const markRead = vi.spyOn(sample.backend.notificationsRepository, 'markRead');
    renderApp(<AlertsScreen />, { backend: sample.backend, path: '/avisos' });
    const control = (await screen.findByRole('button', {
      name: t('parents.alerts.markRead'),
    })) as HTMLButtonElement;
    act(() => {
      control.click();
      control.click();
    });
    await settle();
    expect(markRead).toHaveBeenCalledTimes(1);
  });
});

describe('each request keeps its own failure', () => {
  const failed = () => fail(appError('NETWORK_ERROR', 'Offline'));

  it('keeps the failure of A when B succeeds after it', async () => {
    const sample = guardianBackend();
    await twoOpenRequests(sample);
    let failA!: () => void;
    const gateA = new Promise<void>((resolve) => {
      failA = resolve;
    });
    vi.spyOn(sample.backend.help, 'answer').mockImplementationOnce(async () => {
      await gateA;
      return failed();
    });
    const view = renderApp(<AlertsScreen />, { backend: sample.backend, path: '/avisos' });
    const [first, second] = (await screen.findAllByRole('button', {
      name: t('parents.help.resolved'),
    })) as [HTMLButtonElement, HTMLButtonElement];
    await view.user.click(first);
    await view.user.click(second);
    await waitFor(() =>
      expect(screen.getAllByRole('button', { name: t('parents.help.resolved') })).toHaveLength(1),
    );
    failA();
    expect(await screen.findByRole('alert')).toBeTruthy();
  });

  it('keeps the failure of B when A succeeds after it', async () => {
    const sample = guardianBackend();
    await twoOpenRequests(sample);
    const realAnswer = sample.backend.help.answer;
    let succeedA!: () => void;
    const gateA = new Promise<void>((resolve) => {
      succeedA = resolve;
    });
    vi.spyOn(sample.backend.help, 'answer')
      .mockImplementationOnce(async (...args) => {
        await gateA;
        return realAnswer.apply(sample.backend.help, args);
      })
      .mockImplementationOnce(async () => failed());
    const view = renderApp(<AlertsScreen />, { backend: sample.backend, path: '/avisos' });
    const [first, second] = (await screen.findAllByRole('button', {
      name: t('parents.help.resolved'),
    })) as [HTMLButtonElement, HTMLButtonElement];
    await view.user.click(first);
    await view.user.click(second);
    expect(await screen.findByRole('alert')).toBeTruthy();
    succeedA();
    await waitFor(() =>
      expect(screen.getAllByRole('button', { name: t('parents.help.resolved') })).toHaveLength(1),
    );
    expect(screen.getByRole('alert')).toBeTruthy();
  });

  it('clears the failure when the same request is sent again', async () => {
    const sample = guardianBackend();
    await askForHelp(sample);
    vi.spyOn(sample.backend.help, 'answer').mockResolvedValueOnce(failed());
    const view = renderApp(<AlertsScreen />, { backend: sample.backend, path: '/avisos' });
    const resolved = await screen.findByRole('button', { name: t('parents.help.resolved') });
    await view.user.click(resolved);
    expect(await screen.findByRole('alert')).toBeTruthy();
    await view.user.click(resolved);
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
  });
});

describe('failures of two requests at the same time', () => {
  const banners = () =>
    screen.queryAllByRole('alert').filter((element) => (element.textContent ?? '').trim() !== '');

  it('shows both failures, and each one is cleared by its own retry', async () => {
    const sample = guardianBackend();
    await twoOpenRequests(sample);
    let failFirst!: () => void;
    const gate = new Promise<void>((resolve) => {
      failFirst = resolve;
    });
    vi.spyOn(sample.backend.help, 'answer')
      .mockImplementationOnce(async () => {
        await gate;
        return fail(appError('NETWORK_ERROR', 'Offline'));
      })
      .mockImplementationOnce(async () => fail(appError('NETWORK_ERROR', 'Offline')));
    const view = renderApp(<AlertsScreen />, { backend: sample.backend, path: '/avisos' });
    const [first, second] = (await screen.findAllByRole('button', {
      name: t('parents.help.resolved'),
    })) as [HTMLButtonElement, HTMLButtonElement];
    await view.user.click(first);
    await view.user.click(second);
    await waitFor(() => expect(banners()).toHaveLength(1));
    failFirst();
    await waitFor(() => expect(banners()).toHaveLength(2));
    const [retried] = await screen.findAllByRole('button', { name: t('parents.help.resolved') });
    await view.user.click(retried as HTMLElement);
    await waitFor(() => expect(banners()).toHaveLength(1));
  });

  it('keeps the failure of A when B is sent after it failed', async () => {
    const sample = guardianBackend();
    await twoOpenRequests(sample);
    vi.spyOn(sample.backend.help, 'answer').mockResolvedValueOnce(
      fail(appError('NETWORK_ERROR', 'Offline')),
    );
    const view = renderApp(<AlertsScreen />, { backend: sample.backend, path: '/avisos' });
    const [first, second] = (await screen.findAllByRole('button', {
      name: t('parents.help.resolved'),
    })) as [HTMLButtonElement, HTMLButtonElement];
    await view.user.click(first);
    await waitFor(() => expect(banners()).toHaveLength(1));
    await view.user.click(second);
    await waitFor(() =>
      expect(screen.getAllByRole('button', { name: t('parents.help.resolved') })).toHaveLength(1),
    );
    expect(banners()).toHaveLength(1);
  });
});

describe('a control of the same card that leaves with it', () => {
  it('moves the focus to the heading when the card leaves with the focus on its other button', async () => {
    const sample = guardianBackend();
    await askForHelp(sample);
    const { release } = heldAnswer(sample.backend);
    const view = renderApp(<AlertsScreen />, { backend: sample.backend, path: '/avisos' });
    const resolved = await screen.findByRole('button', { name: t('parents.help.resolved') });
    await view.user.click(resolved);
    screen.getByRole('button', { name: t('parents.help.onMyWay') }).focus();
    await settle();
    release();
    await waitFor(() => expect(document.activeElement?.tagName).toBe('H1'));
  });
});

describe('a failure of an item that left the list', () => {
  it('says the request is closed and offers no retry', async () => {
    const sample = guardianBackend();
    await askForHelp(sample);
    let failAnswer!: () => void;
    const gate = new Promise<void>((resolve) => {
      failAnswer = resolve;
    });
    vi.spyOn(sample.backend.help, 'answer').mockImplementationOnce(async () => {
      await gate;
      return fail(appError('NETWORK_ERROR', 'Offline'));
    });
    const view = renderApp(<AlertsScreen />, { backend: sample.backend, path: '/avisos' });
    const resolved = await screen.findByRole('button', { name: t('parents.help.resolved') });
    await view.user.click(resolved);
    // Another guardian resolves the request while this answer is still running.
    const [id, request] = [...sample.backend.helpRequests.entries()][0] ?? [];
    if (!id || !request) throw new Error('no help request to resolve');
    sample.backend.helpRequests.set(id, { ...request, status: 'RESOLVED' });
    await view.queryClient.invalidateQueries();
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: t('parents.help.resolved') })).toBeNull(),
    );
    failAnswer();
    expect(await screen.findByText(t('errors.HELP_REQUEST_CLOSED'))).toBeTruthy();
    expect(
      screen.queryByText(
        t('parents.help.answerFailed', { name: 'Lia', task: 'Escovar os dentes' }),
      ),
    ).toBeNull();
  });

  it('drops the failure of a notice that was read elsewhere', async () => {
    const sample = guardianBackend();
    sample.backend.notifications.push({
      id: 'n4',
      kind: 'DAILY_DIGEST',
      payload: {},
      createdAt: new Date().toISOString(),
    });
    let failMark!: () => void;
    const gate = new Promise<void>((resolve) => {
      failMark = resolve;
    });
    vi.spyOn(sample.backend.notificationsRepository, 'markRead').mockImplementationOnce(
      async () => {
        await gate;
        return fail(appError('NETWORK_ERROR', 'Offline'));
      },
    );
    const view = renderApp(<AlertsScreen />, { backend: sample.backend, path: '/avisos' });
    await view.user.click(
      await screen.findByRole('button', { name: t('parents.alerts.markRead') }),
    );
    // Read on another device while this mark runs: the notice stays, without the button.
    sample.backend.notifications[0] = {
      ...sample.backend.notifications[0]!,
      readAt: new Date().toISOString(),
    };
    await view.queryClient.invalidateQueries();
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: t('parents.alerts.markRead') })).toBeNull(),
    );
    failMark();
    await settle();
    expect(screen.queryByText(/Tente de novo/)).toBeNull();
  });

  it('drops the failure of a notice that left the list', async () => {
    const sample = guardianBackend();
    sample.backend.notifications.push({
      id: 'n3',
      kind: 'DAILY_DIGEST',
      payload: {},
      createdAt: new Date().toISOString(),
    });
    let failMark!: () => void;
    const gate = new Promise<void>((resolve) => {
      failMark = resolve;
    });
    vi.spyOn(sample.backend.notificationsRepository, 'markRead').mockImplementationOnce(
      async () => {
        await gate;
        return fail(appError('NETWORK_ERROR', 'Offline'));
      },
    );
    const view = renderApp(<AlertsScreen />, { backend: sample.backend, path: '/avisos' });
    await view.user.click(
      await screen.findByRole('button', { name: t('parents.alerts.markRead') }),
    );
    sample.backend.notifications.length = 0;
    await view.queryClient.invalidateQueries();
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: t('parents.alerts.markRead') })).toBeNull(),
    );
    failMark();
    await settle();
    expect(
      screen.queryByText(
        t('parents.alerts.markReadFailed', { notice: t('parents.alerts.kindDigest') }),
      ),
    ).toBeNull();
    expect(screen.queryByText(/Tente de novo/)).toBeNull();
  });
});

describe('each notice keeps its own failure', () => {
  const notice = (id: string) => ({
    id,
    kind: 'DAILY_DIGEST' as const,
    payload: {},
    createdAt: new Date().toISOString(),
  });

  it('marks only the pressed notice as running, and keeps its failure when the other one succeeds', async () => {
    const sample = guardianBackend();
    sample.backend.notifications.push(notice('n1'), notice('n2'));
    let failFirst!: () => void;
    const gate = new Promise<void>((resolve) => {
      failFirst = resolve;
    });
    vi.spyOn(sample.backend.notificationsRepository, 'markRead').mockImplementationOnce(
      async () => {
        await gate;
        return fail(appError('NETWORK_ERROR', 'Offline'));
      },
    );
    const view = renderApp(<AlertsScreen />, { backend: sample.backend, path: '/avisos' });
    const [first, second] = (await screen.findAllByRole('button', {
      name: t('parents.alerts.markRead'),
    })) as [HTMLButtonElement, HTMLButtonElement];
    await view.user.click(first);
    expectRunning(first);
    expect(second.getAttribute('aria-disabled')).toBeNull();
    await view.user.click(second);
    await waitFor(() =>
      expect(screen.getAllByRole('button', { name: t('parents.alerts.markRead') })).toHaveLength(1),
    );
    failFirst();
    expect(await screen.findByRole('alert')).toBeTruthy();
  });
});

describe('the digest says when it is saving', () => {
  it('shows a status line and marks the group busy, and keeps the focus on the chosen time', async () => {
    const sample = guardianBackend();
    const view = renderApp(<AlertsScreen />, { backend: sample.backend, path: '/avisos' });
    const save = vi
      .spyOn(sample.backend.digestSchedule, 'save')
      .mockImplementationOnce(() => new Promise(() => {}));
    const eighteen = await screen.findByRole('radio', { name: '18h' });
    eighteen.focus();
    await view.user.keyboard(' ');
    expect(await screen.findByRole('status')).toBeTruthy();
    expect(screen.getByRole('status').textContent).toBe(t('parents.alerts.digestSaving'));
    expect(
      screen.getByRole('group', { name: t('parents.alerts.digestTime') }).getAttribute('aria-busy'),
    ).toBe('true');
    await settle();
    expect(save).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(eighteen);
  });
});

describe('idempotency keys after an internal failure', () => {
  it('keeps the key of an answer that failed inside the server, so the retry is the same command', async () => {
    const sample = guardianBackend();
    const answer = vi
      .spyOn(sample.backend.help, 'answer')
      .mockResolvedValueOnce(fail(appError('INTERNAL_ERROR', 'Something broke')));
    await askForHelp(sample);
    const view = renderApp(<AlertsScreen />, { backend: sample.backend, path: '/avisos' });
    await view.user.click(await screen.findByRole('button', { name: t('parents.help.onMyWay') }));
    await waitFor(() => expect(answer).toHaveBeenCalledTimes(1));
    await view.user.click(await screen.findByRole('button', { name: t('parents.help.onMyWay') }));
    await waitFor(() => expect(answer).toHaveBeenCalledTimes(2));
    const [firstKey, secondKey] = answer.mock.calls.map((call) => call[2]);
    expect(secondKey).toBe(firstKey);
  });
});

describe('idempotency keys after a refusal', () => {
  it('sends a new key after a definitive refusal, because the first one is spent', async () => {
    const sample = guardianBackend();
    const answer = vi
      .spyOn(sample.backend.help, 'answer')
      .mockResolvedValueOnce(fail(appError('NOT_FOUND', 'Gone')));
    await askForHelp(sample);
    const view = renderApp(<AlertsScreen />, { backend: sample.backend, path: '/avisos' });
    await view.user.click(await screen.findByRole('button', { name: t('parents.help.onMyWay') }));
    await waitFor(() => expect(answer).toHaveBeenCalledTimes(1));
    await view.user.click(await screen.findByRole('button', { name: t('parents.help.onMyWay') }));
    await waitFor(() => expect(answer).toHaveBeenCalledTimes(2));
    const [firstKey, secondKey] = answer.mock.calls.map((call) => call[2]);
    expect(secondKey).not.toBe(firstKey);
  });
});

describe('idempotency keys across answers', () => {
  it('retries a failed answer with its own key, after another answer went in between', async () => {
    const sample = guardianBackend();
    const answer = vi
      .spyOn(sample.backend.help, 'answer')
      .mockResolvedValueOnce(fail(appError('NETWORK_ERROR', 'Offline')));
    function Probe() {
      const mutation = useAnswerHelpRequest();
      return (
        <>
          <button onClick={() => mutation.mutate({ helpRequestId: 'a', answer: 'RESOLVED' })}>
            A
          </button>
          <button onClick={() => mutation.mutate({ helpRequestId: 'b', answer: 'ON_THE_WAY' })}>
            B
          </button>
        </>
      );
    }
    const view = renderApp(<Probe />, { backend: sample.backend });
    await view.user.click(screen.getByRole('button', { name: 'A' }));
    await waitFor(() => expect(answer).toHaveBeenCalledTimes(1));
    await view.user.click(screen.getByRole('button', { name: 'B' }));
    await waitFor(() => expect(answer).toHaveBeenCalledTimes(2));
    await view.user.click(screen.getByRole('button', { name: 'A' }));
    await waitFor(() => expect(answer).toHaveBeenCalledTimes(3));

    const keys = answer.mock.calls.map((call) => call[2]);
    expect(keys[2]).toBe(keys[0]);
    expect(keys[1]).not.toBe(keys[0]);
  });
});

describe('daily digest time', () => {
  it('offers the full hours and keeps another saved hour selectable', async () => {
    const sample = guardianBackend();
    sample.backend.digestTimes.set(sample.backend.guardianId, '09:00');
    renderApp(<AlertsScreen />, { backend: sample.backend, path: '/avisos' });

    const group = await screen.findByRole('radiogroup', { name: t('parents.alerts.digestTime') });
    const labels = within(group)
      .getAllByRole('radio')
      .map((option) => option.textContent);
    expect(labels).toEqual(['7h', '9h', '12h', '18h', '20h', t('parents.alerts.digestOff')]);
    expect(screen.getByRole('radio', { name: '9h', checked: true })).toBeTruthy();
  });

  it('saves the hour the guardian picks, and none turns the digest off', async () => {
    const sample = guardianBackend();
    const view = renderApp(<AlertsScreen />, { backend: sample.backend, path: '/avisos' });
    await view.user.click(await screen.findByRole('radio', { name: '18h' }));
    await waitFor(() =>
      expect(sample.backend.digestTimes.get(sample.backend.guardianId)).toBe('18:00'),
    );

    await view.user.click(screen.getByRole('radio', { name: t('parents.alerts.digestOff') }));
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
      .mockResolvedValueOnce(fail(appError('NETWORK_ERROR', 'Offline')));
    const view = renderApp(<AlertsScreen />, { backend: sample.backend, path: '/avisos' });

    await view.user.click(
      await screen.findByRole('button', { name: t('common.actions.tryAgain') }),
    );
    expect(await screen.findByText(t('parents.alerts.empty'))).toBeTruthy();
    expect(list).toHaveBeenCalledTimes(2);
  });
});

describe('failures and waiting on the alerts screen', () => {
  it('announces a failed answer and keeps the request there to try again', async () => {
    const sample = guardianBackend();
    await askForHelp(sample);
    vi.spyOn(sample.backend.help, 'answer').mockResolvedValueOnce(
      fail(appError('NETWORK_ERROR', 'Offline')),
    );
    const view = renderApp(<AlertsScreen />, { backend: sample.backend, path: '/avisos' });
    await view.user.click(await screen.findByRole('button', { name: t('parents.help.resolved') }));
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.getByRole('button', { name: t('parents.help.resolved') })).toBeTruthy();
  });

  it('announces a failed mark as read', async () => {
    const sample = guardianBackend();
    sample.backend.notifications.push({
      id: 'n1',
      kind: 'DAILY_DIGEST',
      payload: {},
      createdAt: new Date().toISOString(),
    });
    vi.spyOn(sample.backend.notificationsRepository, 'markRead').mockResolvedValueOnce(
      fail(appError('NETWORK_ERROR', 'Offline')),
    );
    const view = renderApp(<AlertsScreen />, { backend: sample.backend, path: '/avisos' });
    await view.user.click(
      await screen.findByRole('button', { name: t('parents.alerts.markRead') }),
    );
    expect(await screen.findByRole('alert')).toBeTruthy();
  });

  it('announces a failed digest save', async () => {
    const sample = guardianBackend();
    const view = renderApp(<AlertsScreen />, { backend: sample.backend, path: '/avisos' });
    vi.spyOn(sample.backend.digestSchedule, 'save').mockResolvedValueOnce(
      fail(appError('NETWORK_ERROR', 'Offline')),
    );
    await view.user.click(await screen.findByRole('radio', { name: '18h' }));
    expect(await screen.findByRole('alert')).toBeTruthy();
  });

  it('ignores another digest time while the first one saves', async () => {
    const sample = guardianBackend();
    const view = renderApp(<AlertsScreen />, { backend: sample.backend, path: '/avisos' });
    const save = vi
      .spyOn(sample.backend.digestSchedule, 'save')
      .mockImplementationOnce(() => new Promise(() => {}));
    await view.user.click(await screen.findByRole('radio', { name: '18h' }));
    await view.user.click(screen.getByRole('radio', { name: '20h' }));
    expect(save).toHaveBeenCalledTimes(1);
  });

  it('retries a digest time that did not load', async () => {
    const sample = guardianBackend();
    vi.spyOn(sample.backend.digestSchedule, 'get').mockResolvedValueOnce(
      fail(appError('NETWORK_ERROR', 'Offline')),
    );
    const view = renderApp(<AlertsScreen />, { backend: sample.backend, path: '/avisos' });
    await view.user.click(
      await screen.findByRole('button', { name: t('common.actions.tryAgain') }),
    );
    expect(
      await screen.findByRole('radiogroup', { name: t('parents.alerts.digestTime') }),
    ).toBeTruthy();
  });
});

describe('what the screen shows', () => {
  it('lists help requests first, then the other notices, and the digest last', async () => {
    const sample = guardianBackend();
    await askForHelp(sample);
    sample.backend.notifications.push({
      id: 'n2',
      kind: 'HELP_ANSWERED',
      payload: {},
      createdAt: new Date().toISOString(),
    });
    renderApp(<AlertsScreen />, { backend: sample.backend, path: '/avisos' });
    const help = await screen.findByText(
      t('parents.help.asked', { name: 'Lia', task: 'Escovar os dentes' }),
    );
    const notice = await screen.findByText(t('parents.alerts.kindHelpAnswered'));
    const digest = screen.getByRole('radiogroup', { name: t('parents.alerts.digestTime') });
    expect(help.compareDocumentPosition(notice) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(notice.compareDocumentPosition(digest) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('says "agora" for a request made this minute, and shows no heading over an empty list', async () => {
    const sample = guardianBackend();
    await askForHelp(sample);
    const first = renderApp(<AlertsScreen />, { backend: sample.backend, path: '/avisos' });
    expect(await screen.findByText(t('parents.help.now'))).toBeTruthy();
    expect(screen.queryByText('há 0 min')).toBeNull();
    first.unmount();

    const empty = guardianBackend();
    renderApp(<AlertsScreen />, { backend: empty.backend, path: '/avisos' });
    expect(await screen.findByText(t('parents.alerts.empty'))).toBeTruthy();
    expect(screen.queryByRole('heading', { name: t('parents.alerts.helpSection') })).toBeNull();
  });

  it('says the hour it saved, in the words of the selector', async () => {
    const sample = guardianBackend();
    const view = renderApp(<AlertsScreen />, { backend: sample.backend, path: '/avisos' });
    await view.user.click(await screen.findByRole('radio', { name: '18h' }));
    expect(await screen.findByText('Resumo diário marcado para 18h.')).toBeTruthy();
  });
});
