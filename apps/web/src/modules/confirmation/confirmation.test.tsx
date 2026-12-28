// @vitest-environment jsdom
import { appError } from '@app/application';
import type { InMemoryBackend, SampleFamily } from '@app/application/testing';
import { businessRules, fail } from '@app/domain';
import { t } from '@app/i18n';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { onlineManager } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';
import { expectNoAxeViolations, guardianBackend, renderApp } from '@/testing/render';
import { useFamilyRealtime } from '@/shared';
import { QueueScreen } from '.';

/** Puts today's occurrence of a task in the queue, as if the child had sent it. */
function submit(backend: InMemoryBackend, taskId: string, childId: string, extra = {}) {
  const day = backend.dayAfter(0);
  const occurrence = [...backend.occurrences.values()].find(
    (entry) => entry.taskId === taskId && entry.childId === childId && entry.day === day,
  );
  if (!occurrence) throw new Error('missing occurrence');
  backend.occurrences.set(occurrence.id, { ...occurrence, status: 'SUBMITTED', ...extra });
  return occurrence.id;
}

function familyWithSubmissions(): SampleFamily & { liaId: string; theoId: string } {
  const family = guardianBackend();
  const { backend, tasks, children } = family;
  const liaId = submit(backend, tasks.homework, children.lia);
  const theoId = submit(backend, tasks.drawing, children.theo);
  return { ...family, liaId, theoId };
}

const rowOf = (title: string) => screen.getByText(title).closest('li') as HTMLElement;

/**
 * Holds the queue reads after the first `passes` ones, until the test releases them. The refresh that
 * follows a failure is the first read; the reread that tells whether the task left is the next.
 */
function holdQueueReads(backend: InMemoryBackend) {
  let gate: Promise<void> | undefined;
  let open = () => undefined as void;
  let passes = 0;
  const read = backend.confirmations.queue;
  backend.confirmations.queue = async (options) => {
    if (gate && passes > 0) passes -= 1;
    else if (gate) await gate;
    return read(options);
  };
  return {
    hold(allowed = 0) {
      passes = allowed;
      gate = new Promise<void>((resolve) => {
        open = resolve;
      });
    },
    release: () => open(),
  };
}

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe('confirmation queue', () => {
  it('says one point in the singular when the task is worth one', async () => {
    const { backend, tasks, children } = guardianBackend();
    submit(backend, tasks.homework, children.lia, { pointsSnapshot: 1 });
    const view = renderApp(<QueueScreen />, { backend, path: '/confirmacoes' });
    await view.user.click(
      await screen.findByRole('button', {
        name: t('parents.queue.approveItem', { task: 'Lição de casa', kid: 'Lia' }),
      }),
    );
    expect(await screen.findByText('Lição de casa aprovada. Lia ganhou 1 ponto.')).toBeTruthy();
  });

  it('approves one item with one press and credits its points', async () => {
    const { backend, children } = familyWithSubmissions();
    const view = renderApp(<QueueScreen />, { backend, path: '/confirmacoes' });
    const homework = t('parents.queue.approveItem', { task: 'Lição de casa', kid: 'Lia' });
    await view.user.click(await screen.findByRole('button', { name: homework }));
    expect(await screen.findByText(/Lição de casa aprovada/)).toBeTruthy();
    await waitFor(() => expect(screen.queryByRole('button', { name: homework })).toBeNull());
    expect(backend.balance(children.lia)).toBe(15);
  });

  it('names the failed tasks in the batch notice, even when their rows leave the queue', async () => {
    const { backend, children, tasks, theoId } = familyWithSubmissions();
    const extraId = submit(backend, tasks.tidyRoom, children.lia);
    const view = renderApp(<QueueScreen />, { backend, path: '/confirmacoes' });
    await screen.findByRole('button', {
      name: t('parents.queue.approveItem', { task: 'Lição de casa', kid: 'Lia' }),
    });

    // Another guardian approves one of them after the queue was shown.
    backend.occurrences.set(extraId, { ...backend.occurrences.get(extraId)!, status: 'APPROVED' });
    // The batch reports one item as failed, although the server did approve it: its row leaves on refetch.
    const approveBatch = backend.confirmations.approveBatch;
    backend.confirmations.approveBatch = async (ids, key) => {
      const result = await approveBatch(ids, key);
      if (!result.success) return result;
      return {
        ...result,
        data: result.data.map((item) =>
          item.occurrenceId === theoId
            ? { ...item, outcome: 'FAILED' as const, errorCode: 'INTERNAL_ERROR' }
            : item,
        ),
      };
    };

    await view.user.click(screen.getByRole('button', { name: t('parents.queue.selectAll') }));
    await view.user.click(
      screen.getByRole('button', { name: t('parents.queue.approveSelected', { count: 3 }) }),
    );

    expect(await screen.findByText(/1 aprovada agora\./)).toBeTruthy();
    expect(screen.getByText(/1 já estava aprovada por outro responsável\./)).toBeTruthy();
    expect(screen.getByText(/Não foi possível aprovar: Desenhar \(Theo\)\./)).toBeTruthy();
    await waitFor(() => expect(screen.queryByText('Desenhar')).toBeNull());
  });

  it('returns an item only with a message, refusing an empty one beside the field', async () => {
    const { backend, children } = familyWithSubmissions();
    const view = renderApp(<QueueScreen />, { backend, path: '/confirmacoes' });
    await view.user.click(
      await screen.findByRole('button', {
        name: t('parents.queue.returnItem', { task: 'Lição de casa', kid: 'Lia' }),
      }),
    );
    await view.user.click(screen.getByRole('button', { name: t('parents.queue.returnSend') }));
    const field = screen.getByLabelText(t('parents.queue.returnLabel'));
    expect(await screen.findByText(t('parents.queue.returnRequired'))).toBeTruthy();
    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(document.activeElement).toBe(field);

    await view.user.type(field, 'Faltou guardar o lápis');
    await view.user.click(screen.getByRole('button', { name: t('parents.queue.returnSend') }));
    await waitFor(() =>
      expect(
        screen.queryByRole('button', {
          name: t('parents.queue.approveItem', { task: 'Lição de casa', kid: 'Lia' }),
        }),
      ).toBeNull(),
    );
    expect(backend.balance(children.lia)).toBe(0);
  });

  it('keeps a failed return in its row, with the error beside it and focused', async () => {
    const { backend } = familyWithSubmissions();
    const view = renderApp(<QueueScreen />, { backend, path: '/confirmacoes' });
    const decide = backend.confirmations.decide;
    backend.confirmations.decide = (input, key) =>
      input.decision === 'RETURN'
        ? Promise.resolve(fail(appError('NETWORK_ERROR', 'offline')))
        : decide(input, key);
    await view.user.click(
      await screen.findByRole('button', {
        name: t('parents.queue.returnItem', { task: 'Lição de casa', kid: 'Lia' }),
      }),
    );
    await view.user.type(screen.getByLabelText(t('parents.queue.returnLabel')), 'Guarde o lápis');
    await view.user.click(screen.getByRole('button', { name: t('parents.queue.returnSend') }));
    const error = await within(rowOf('Lição de casa')).findByRole('alert');
    expect(error.textContent).toContain(t('errors.NETWORK_ERROR'));
    expect(document.activeElement).toBe(error);
  });

  it('says in the notice when a return finds the task already approved by another guardian', async () => {
    const { backend, tasks, children } = familyWithSubmissions();
    const view = renderApp(<QueueScreen />, { backend, path: '/confirmacoes' });
    const occurrence = [...backend.occurrences.values()].find(
      (entry) => entry.taskId === tasks.homework && entry.childId === children.lia,
    )!;
    await screen.findByText('Lição de casa');
    backend.occurrences.set(occurrence.id, { ...occurrence, status: 'APPROVED' });
    await view.user.click(
      await screen.findByRole('button', {
        name: t('parents.queue.returnItem', { task: 'Lição de casa', kid: 'Lia' }),
      }),
    );
    await view.user.type(screen.getByLabelText(t('parents.queue.returnLabel')), 'Guarde o lápis');
    await view.user.click(screen.getByRole('button', { name: t('parents.queue.returnSend') }));
    const notice = await screen.findByText(
      t('parents.queue.returnedAfterApproved', { task: 'Lição de casa' }),
    );
    expect(document.activeElement).toBe(notice);
  });

  it('says in the notice when an approval finds the task already returned', async () => {
    const { backend, tasks, children } = familyWithSubmissions();
    const view = renderApp(<QueueScreen />, { backend, path: '/confirmacoes' });
    const occurrence = [...backend.occurrences.values()].find(
      (entry) => entry.taskId === tasks.homework && entry.childId === children.lia,
    )!;
    await screen.findByText('Lição de casa');
    backend.occurrences.set(occurrence.id, { ...occurrence, status: 'RETURNED' });
    await view.user.click(
      await screen.findByRole('button', {
        name: t('parents.queue.approveItem', { task: 'Lição de casa', kid: 'Lia' }),
      }),
    );
    const notice = await screen.findByText(
      t('parents.queue.approvedAfterReturned', { task: 'Lição de casa' }),
    );
    expect(document.activeElement).toBe(notice);
  });

  it('moves the focus to the notice again when a second return of the same child is sent', async () => {
    const { backend, tasks, children } = familyWithSubmissions();
    submit(backend, tasks.tidyRoom, children.lia, { evidencePath: 'lia/room.jpg' });
    const view = renderApp(<QueueScreen />, { backend, path: '/confirmacoes' });
    const returnAndWait = async (task: string) => {
      await view.user.click(
        await screen.findByRole('button', {
          name: t('parents.queue.returnItem', { task, kid: 'Lia' }),
        }),
      );
      await view.user.type(
        screen.getByLabelText(t('parents.queue.returnLabel')),
        'Refaça com calma',
      );
      await view.user.click(screen.getByRole('button', { name: t('parents.queue.returnSend') }));
      await waitFor(() => expect(screen.queryByText(task)).toBeNull());
    };
    await returnAndWait('Lição de casa');
    await returnAndWait('Arrumar o quarto');
    // The second return started from its own button, so the focus was not on the notice before it.
    await waitFor(() =>
      expect(document.activeElement).toBe(
        screen.getByText(t('parents.queue.returnedToast', { name: 'Lia' })),
      ),
    );
  });

  it('says in the notice when a return fails because the task left the queue', async () => {
    const { backend, tasks, children } = familyWithSubmissions();
    const view = renderApp(<QueueScreen />, { backend, path: '/confirmacoes' });
    const occurrence = [...backend.occurrences.values()].find(
      (entry) => entry.taskId === tasks.homework && entry.childId === children.lia,
    )!;
    await screen.findByText('Lição de casa');
    // The task leaves the queue (its child was archived) while the return is refused.
    backend.occurrences.set(occurrence.id, { ...occurrence, status: 'PENDING' });
    backend.confirmations.decide = () => Promise.resolve(fail(appError('NOT_FOUND', 'gone')));
    await view.user.click(
      await screen.findByRole('button', {
        name: t('parents.queue.returnItem', { task: 'Lição de casa', kid: 'Lia' }),
      }),
    );
    await view.user.type(screen.getByLabelText(t('parents.queue.returnLabel')), 'Guarde o lápis');
    await view.user.click(screen.getByRole('button', { name: t('parents.queue.returnSend') }));
    const notice = await screen.findByText(
      t('parents.queue.leftQueueRemoved', { task: 'Lição de casa' }),
    );
    expect(notice.textContent).toBe(
      'Lição de casa não está mais na fila, porque foi removida ou arquivada.',
    );
    expect(document.activeElement).toBe(notice);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('keeps the focus on an approval while it runs, sends it once, and keeps the focus after it fails', async () => {
    const { backend } = familyWithSubmissions();
    const view = renderApp(<QueueScreen />, { backend, path: '/confirmacoes' });
    let calls = 0;
    let release = () => undefined as void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    backend.confirmations.decide = async () => {
      calls += 1;
      await gate;
      return fail(appError('NETWORK_ERROR', 'offline'));
    };
    const approve = await screen.findByRole('button', {
      name: t('parents.queue.approveItem', { task: 'Lição de casa', kid: 'Lia' }),
    });
    approve.focus();
    await view.user.keyboard('{Enter}');
    await waitFor(() => expect(calls).toBe(1));
    expect(approve.hasAttribute('disabled')).toBe(false);
    expect(document.activeElement).toBe(approve);
    await view.user.keyboard('{Enter}');
    expect(calls).toBe(1);
    release();
    const error = await screen.findByRole('alert');
    expect(document.activeElement).toBe(error);
  });

  it('keeps the focus on a return while it runs, sends it once, and keeps the focus after it fails', async () => {
    const { backend } = familyWithSubmissions();
    const view = renderApp(<QueueScreen />, { backend, path: '/confirmacoes' });
    let calls = 0;
    let release = () => undefined as void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    backend.confirmations.decide = async (input) => {
      if (input.decision !== 'RETURN') return fail(appError('NETWORK_ERROR', 'offline'));
      calls += 1;
      await gate;
      return fail(appError('NETWORK_ERROR', 'offline'));
    };
    await view.user.click(
      await screen.findByRole('button', {
        name: t('parents.queue.returnItem', { task: 'Lição de casa', kid: 'Lia' }),
      }),
    );
    await view.user.type(screen.getByLabelText(t('parents.queue.returnLabel')), 'Guarde o lápis');
    const send = screen.getByRole('button', { name: t('parents.queue.returnSend') });
    send.focus();
    await view.user.keyboard('{Enter}');
    await waitFor(() => expect(calls).toBe(1));
    expect(send.hasAttribute('disabled')).toBe(false);
    expect(document.activeElement).toBe(send);
    await view.user.keyboard('{Enter}');
    expect(calls).toBe(1);
    release();
    await screen.findByRole('alert');
    expect(document.activeElement).not.toBe(document.body);
  });

  it('keeps the focus on a batch while it runs, sends it once, and keeps the focus after it fails', async () => {
    const { backend } = familyWithSubmissions();
    const view = renderApp(<QueueScreen />, { backend, path: '/confirmacoes' });
    await screen.findByRole('button', {
      name: t('parents.queue.approveItem', { task: 'Lição de casa', kid: 'Lia' }),
    });
    let calls = 0;
    let release = () => undefined as void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    backend.confirmations.approveBatch = async () => {
      calls += 1;
      await gate;
      return fail(appError('NETWORK_ERROR', 'offline'));
    };
    await view.user.click(screen.getByRole('button', { name: t('parents.queue.selectAll') }));
    const batch = screen.getByRole('button', {
      name: t('parents.queue.approveSelected', { count: 2 }),
    });
    batch.focus();
    await view.user.keyboard('{Enter}');
    await waitFor(() => expect(calls).toBe(1));
    expect(batch.hasAttribute('disabled')).toBe(false);
    expect(document.activeElement).toBe(batch);
    await view.user.keyboard('{Enter}');
    expect(calls).toBe(1);
    release();
    await waitFor(() => expect(screen.getByRole('status').textContent).not.toBe(''));
    expect(document.activeElement).not.toBe(document.body);
  });

  it('selects at most 100 items at once, says so, and keeps a hand-picked 101st out', async () => {
    const { backend } = familyWithSubmissions();
    const sample = [...backend.occurrences.values()].find((entry) => entry.status === 'SUBMITTED')!;
    for (let index = 0; index < 100; index += 1) {
      backend.occurrences.set(`extra-${index}`, { ...sample, id: `extra-${index}` });
    }
    const view = renderApp(<QueueScreen />, { backend, path: '/confirmacoes' });
    await view.user.click(
      await screen.findByRole('button', { name: t('parents.queue.selectAll') }),
    );
    expect(
      screen.getByRole('button', { name: t('parents.queue.approveSelected', { count: 100 }) }),
    ).toBeTruthy();
    expect(screen.getByText(t('parents.queue.batchLimitReached', { count: 100 }))).toBeTruthy();
    const unchecked = screen
      .getAllByRole('checkbox')
      .find((box) => !(box as HTMLInputElement).checked);
    expect(unchecked).toBeTruthy();
    await view.user.click(unchecked!);
    expect(
      screen.getByRole('button', { name: t('parents.queue.approveSelected', { count: 100 }) }),
    ).toBeTruthy();
  });

  it('moves the focus off the row when an approval removes it, never to the body', async () => {
    const { backend } = familyWithSubmissions();
    const view = renderApp(<QueueScreen />, { backend, path: '/confirmacoes' });
    const approve = await screen.findByRole('button', {
      name: t('parents.queue.approveItem', { task: 'Lição de casa', kid: 'Lia' }),
    });
    approve.focus();
    await view.user.keyboard('{Enter}');
    await waitFor(() =>
      expect(
        screen.queryByRole('button', {
          name: t('parents.queue.approveItem', { task: 'Lição de casa', kid: 'Lia' }),
        }),
      ).toBeNull(),
    );
    await waitFor(() => expect(document.activeElement?.getAttribute('role')).toBe('status'));
  });

  it('shows the other Approve buttons as unavailable while one approval runs, and sends nothing from them', async () => {
    const { backend } = familyWithSubmissions();
    const view = renderApp(<QueueScreen />, { backend, path: '/confirmacoes' });
    let calls = 0;
    let release = () => undefined as void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    backend.confirmations.decide = async () => {
      calls += 1;
      await gate;
      return fail(appError('NETWORK_ERROR', 'offline'));
    };
    const lia = await screen.findByRole('button', {
      name: t('parents.queue.approveItem', { task: 'Lição de casa', kid: 'Lia' }),
    });
    const theo = screen.getByRole('button', {
      name: t('parents.queue.approveItem', { task: 'Desenhar', kid: 'Theo' }),
    });
    lia.focus();
    await view.user.keyboard('{Enter}');
    await waitFor(() => expect(calls).toBe(1));
    expect(theo.getAttribute('aria-disabled')).toBe('true');
    theo.focus();
    await view.user.keyboard('{Enter}');
    expect(calls).toBe(1);
    release();
    await waitFor(() => expect(theo.getAttribute('aria-disabled')).toBeNull());
  });

  it('counts only the selected tasks still in the queue toward the 100 limit', async () => {
    const { backend } = familyWithSubmissions();
    const sample = [...backend.occurrences.values()].find((entry) => entry.status === 'SUBMITTED')!;
    for (let index = 0; index < 100; index += 1) {
      backend.occurrences.set(`extra-${index}`, { ...sample, id: `extra-${index}` });
    }
    function Realtime() {
      useFamilyRealtime(backend.familyId);
      return null;
    }
    const view = renderApp(
      <>
        <Realtime />
        <QueueScreen />
      </>,
      { backend, path: '/confirmacoes' },
    );
    await view.user.click(
      await screen.findByRole('button', { name: t('parents.queue.selectAll') }),
    );
    // A selected task leaves the queue by another device: it no longer counts toward the limit.
    backend.occurrences.set('extra-0', {
      ...backend.occurrences.get('extra-0')!,
      status: 'APPROVED',
    });
    backend.emit({ topic: 'occurrence', type: 'UPDATE' });
    await waitFor(() => expect(screen.getAllByRole('checkbox')).toHaveLength(101));
    const unchecked = screen
      .getAllByRole('checkbox')
      .find((box) => !(box as HTMLInputElement).checked);
    await view.user.click(unchecked!);
    expect(
      screen.getByRole('button', { name: t('parents.queue.approveSelected', { count: 100 }) }),
    ).toBeTruthy();
  });

  it('announces the limit in a live note once 100 tasks are selected', async () => {
    const { backend } = familyWithSubmissions();
    const sample = [...backend.occurrences.values()].find((entry) => entry.status === 'SUBMITTED')!;
    for (let index = 0; index < 100; index += 1) {
      backend.occurrences.set(`extra-${index}`, { ...sample, id: `extra-${index}` });
    }
    const view = renderApp(<QueueScreen />, { backend, path: '/confirmacoes' });
    await view.user.click(
      await screen.findByRole('button', { name: t('parents.queue.selectAll') }),
    );
    const note = screen.getByText(t('parents.queue.batchLimitReached', { count: 100 }));
    expect(note.getAttribute('aria-live')).toBe('polite');
  });

  it('sends a lost return again with the same idempotency key', async () => {
    const { backend } = familyWithSubmissions();
    const view = renderApp(<QueueScreen />, { backend, path: '/confirmacoes' });
    const real = backend.confirmations.decide;
    const keys: string[] = [];
    backend.confirmations.decide = async (input, key) => {
      keys.push(key);
      if (keys.length === 1) return fail(appError('NETWORK_ERROR', 'offline'));
      return real(input, key);
    };
    await view.user.click(
      await screen.findByRole('button', {
        name: t('parents.queue.returnItem', { task: 'Lição de casa', kid: 'Lia' }),
      }),
    );
    await view.user.type(screen.getByLabelText(t('parents.queue.returnLabel')), 'Guarde o lápis');
    await view.user.click(screen.getByRole('button', { name: t('parents.queue.returnSend') }));
    await screen.findByRole('alert');
    await view.user.click(screen.getByRole('button', { name: t('parents.queue.returnSend') }));
    await waitFor(() => expect(keys).toHaveLength(2));
    expect(keys[1]).toBe(keys[0]);
  });

  it('sends a return again with a new idempotency key after a known refusal', async () => {
    const { backend } = familyWithSubmissions();
    const view = renderApp(<QueueScreen />, { backend, path: '/confirmacoes' });
    const real = backend.confirmations.decide;
    const keys: string[] = [];
    backend.confirmations.decide = async (input, key) => {
      keys.push(key);
      if (keys.length === 1) return fail(appError('FORBIDDEN', 'no'));
      return real(input, key);
    };
    await view.user.click(
      await screen.findByRole('button', {
        name: t('parents.queue.returnItem', { task: 'Lição de casa', kid: 'Lia' }),
      }),
    );
    await view.user.type(screen.getByLabelText(t('parents.queue.returnLabel')), 'Guarde o lápis');
    await view.user.click(screen.getByRole('button', { name: t('parents.queue.returnSend') }));
    await screen.findByRole('alert');
    await view.user.click(screen.getByRole('button', { name: t('parents.queue.returnSend') }));
    await waitFor(() => expect(keys).toHaveLength(2));
    expect(keys[1]).not.toBe(keys[0]);
  });

  it('keeps an approval row busy until its failure is shown: a press meanwhile sends nothing', async () => {
    const { backend } = familyWithSubmissions();
    const view = renderApp(<QueueScreen />, { backend, path: '/confirmacoes' });
    const reads = holdQueueReads(backend);
    const real = backend.confirmations.decide;
    let calls = 0;
    backend.confirmations.decide = async (input, key) => {
      calls += 1;
      if (calls === 1) return fail(appError('NETWORK_ERROR', 'offline'));
      return real(input, key);
    };
    const lia = await screen.findByRole('button', {
      name: t('parents.queue.approveItem', { task: 'Lição de casa', kid: 'Lia' }),
    });
    const theo = screen.getByRole('button', {
      name: t('parents.queue.approveItem', { task: 'Desenhar', kid: 'Theo' }),
    });
    reads.hold(1);
    lia.focus();
    await view.user.keyboard('{Enter}');
    await waitFor(() => expect(calls).toBe(1));
    await view.user.keyboard('{Enter}');
    theo.focus();
    await view.user.keyboard('{Enter}');
    await pause(50);
    expect(calls).toBe(1);
    reads.release();
    await screen.findByRole('alert');
    lia.focus();
    await view.user.keyboard('{Enter}');
    await waitFor(() => expect(calls).toBe(2));
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    expect(screen.getByRole('status').textContent).toContain('Lia');
  });

  it('never lets an approval failure that was read late overwrite the next approval', async () => {
    const { backend } = familyWithSubmissions();
    const view = renderApp(<QueueScreen />, { backend, path: '/confirmacoes' });
    const reads = holdQueueReads(backend);
    const real = backend.confirmations.decide;
    let calls = 0;
    backend.confirmations.decide = async (input, key) => {
      calls += 1;
      if (calls === 1) return fail(appError('NETWORK_ERROR', 'offline'));
      return real(input, key);
    };
    const lia = await screen.findByRole('button', {
      name: t('parents.queue.approveItem', { task: 'Lição de casa', kid: 'Lia' }),
    });
    const theo = screen.getByRole('button', {
      name: t('parents.queue.approveItem', { task: 'Desenhar', kid: 'Theo' }),
    });
    reads.hold(1);
    lia.focus();
    await view.user.keyboard('{Enter}');
    await waitFor(() => expect(calls).toBe(1));
    theo.focus();
    await view.user.keyboard('{Enter}');
    await pause(50);
    expect(calls).toBe(1);
    reads.release();
    await screen.findByRole('alert');
    theo.focus();
    await view.user.keyboard('{Enter}');
    await waitFor(() => expect(theo.isConnected).toBe(false));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByRole('status').textContent).toContain('Desenhar');
  });

  /** Every live region of the page that says something: the page also keeps an empty one. */
  const statusText = () =>
    screen
      .queryAllByRole('status')
      .map((node) => node.textContent ?? '')
      .join(' ');

  it('releases an approval row at once with the connection message when the connection drops during its reread', async () => {
    const { backend } = familyWithSubmissions();
    const view = renderApp(<QueueScreen />, { backend, path: '/confirmacoes' });
    const reads = holdQueueReads(backend);
    const real = backend.confirmations.decide;
    let calls = 0;
    backend.confirmations.decide = async (input, key) => {
      calls += 1;
      if (calls === 1) return fail(appError('NETWORK_ERROR', 'offline'));
      return real(input, key);
    };
    const lia = await screen.findByRole('button', {
      name: t('parents.queue.approveItem', { task: 'Lição de casa', kid: 'Lia' }),
    });
    reads.hold(1);
    lia.focus();
    await view.user.keyboard('{Enter}');
    await waitFor(() => expect(calls).toBe(1));
    try {
      await pause(50);
      onlineManager.setOnline(false);
      await screen.findByText(t('errors.NETWORK_ERROR'), undefined, { timeout: 2000 });
      expect(lia.getAttribute('aria-busy')).not.toBe('true');
    } finally {
      onlineManager.setOnline(true);
      reads.release();
    }
  });

  it('never lets a reread that ends late overwrite the approval that came after it', async () => {
    const { backend } = familyWithSubmissions();
    const view = renderApp(<QueueScreen />, { backend, path: '/confirmacoes' });
    const read = backend.confirmations.queue;
    // The read of the approval itself passes; the reread that follows the failure stays open until the end.
    let openLateReread = () => undefined as void;
    const lateReread = new Promise<void>((resolve) => {
      openLateReread = resolve;
    });
    let reads = 0;
    backend.confirmations.queue = async (options) => {
      reads += 1;
      // The answer is taken before the wait, so the late one still lists what was approved meanwhile.
      const answer = await read(options);
      if (reads === 2) await lateReread;
      return answer;
    };
    const real = backend.confirmations.decide;
    let calls = 0;
    backend.confirmations.decide = async (input, key) => {
      calls += 1;
      if (calls === 1) return fail(appError('NETWORK_ERROR', 'offline'));
      return real(input, key);
    };
    const lia = await screen.findByRole('button', {
      name: t('parents.queue.approveItem', { task: 'Lição de casa', kid: 'Lia' }),
    });
    const theo = screen.getByRole('button', {
      name: t('parents.queue.approveItem', { task: 'Desenhar', kid: 'Theo' }),
    });
    reads = 0;
    lia.focus();
    await view.user.keyboard('{Enter}');
    await waitFor(() => expect(calls).toBe(1));
    await pause(50);
    try {
      onlineManager.setOnline(false);
      await screen.findByText(t('errors.NETWORK_ERROR'), undefined, { timeout: 2000 });
    } finally {
      onlineManager.setOnline(true);
    }
    theo.focus();
    await view.user.keyboard('{Enter}');
    await waitFor(() => expect(calls).toBe(2));
    await waitFor(() => expect(statusText()).toContain('Theo'));
    openLateReread();
    await pause(100);
    expect(screen.queryByText(t('errors.NETWORK_ERROR'))).toBeNull();
    expect(statusText()).toContain('Theo');
    expect(
      screen.queryByRole('button', {
        name: t('parents.queue.approveItem', { task: 'Desenhar', kid: 'Theo' }),
      }),
    ).toBeNull();
    backend.confirmations.queue = read;
  });

  it('keeps a return row busy until its failure is shown: a second send meanwhile sends nothing', async () => {
    const { backend } = familyWithSubmissions();
    const view = renderApp(<QueueScreen />, { backend, path: '/confirmacoes' });
    const reads = holdQueueReads(backend);
    const real = backend.confirmations.decide;
    let calls = 0;
    backend.confirmations.decide = async (input, key) => {
      calls += 1;
      if (calls === 1) return fail(appError('NETWORK_ERROR', 'offline'));
      return real(input, key);
    };
    await view.user.click(
      await screen.findByRole('button', {
        name: t('parents.queue.returnItem', { task: 'Lição de casa', kid: 'Lia' }),
      }),
    );
    await view.user.type(screen.getByLabelText(t('parents.queue.returnLabel')), 'Guarde o lápis');
    reads.hold(1);
    const send = screen.getByRole('button', { name: t('parents.queue.returnSend') });
    send.focus();
    await view.user.keyboard('{Enter}');
    await waitFor(() => expect(calls).toBe(1));
    await view.user.keyboard('{Enter}');
    await pause(50);
    expect(calls).toBe(1);
    reads.release();
    await screen.findByRole('alert');
    send.focus();
    await view.user.keyboard('{Enter}');
    await waitFor(() => expect(calls).toBe(2));
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    expect(screen.getByRole('status').textContent).toContain('Lia');
  });

  it('clears the success notice of an earlier approval when a return fails', async () => {
    const { backend } = familyWithSubmissions();
    const view = renderApp(<QueueScreen />, { backend, path: '/confirmacoes' });
    await view.user.click(
      await screen.findByRole('button', {
        name: t('parents.queue.approveItem', { task: 'Lição de casa', kid: 'Lia' }),
      }),
    );
    await screen.findByText(/aprovada\./);
    backend.confirmations.decide = async () => fail(appError('NETWORK_ERROR', 'offline'));
    await view.user.click(
      await screen.findByRole('button', {
        name: t('parents.queue.returnItem', { task: 'Desenhar', kid: 'Theo' }),
      }),
    );
    await view.user.type(screen.getByLabelText(t('parents.queue.returnLabel')), 'Guarde o lápis');
    await view.user.click(screen.getByRole('button', { name: t('parents.queue.returnSend') }));
    await screen.findByRole('alert');
    expect(screen.queryByText(/aprovada\./)).toBeNull();
  });

  it('moves the focus to Previous when a press disables Next at the last task', async () => {
    const { backend } = familyWithSubmissions();
    const view = renderApp(<QueueScreen />, {
      backend,
      path: '/confirmacoes',
      complexity: 'simple',
    });
    const next = await screen.findByRole('button', { name: t('parents.queue.next') });
    next.focus();
    await view.user.keyboard('{Enter}');
    const previous = screen.getByRole('button', { name: t('parents.queue.previous') });
    await waitFor(() => expect(document.activeElement).toBe(previous));
  });

  it('returns the focus to the Return button when the return is cancelled', async () => {
    const { backend } = familyWithSubmissions();
    const view = renderApp(<QueueScreen />, { backend, path: '/confirmacoes' });
    const opener = await screen.findByRole('button', {
      name: t('parents.queue.returnItem', { task: 'Lição de casa', kid: 'Lia' }),
    });
    opener.focus();
    await view.user.keyboard('{Enter}');
    const cancel = await screen.findByRole('button', { name: t('common.actions.cancel') });
    cancel.focus();
    await view.user.keyboard('{Enter}');
    await waitFor(() => expect(document.activeElement).toBe(opener));
  });

  it('moves the focus to See photo when a retried photo link works', async () => {
    const { backend, tasks, children } = familyWithSubmissions();
    submit(backend, tasks.tidyRoom, children.lia, { evidencePath: 'lia/room.jpg' });
    const read = backend.confirmations.queue;
    let linkReady = false;
    backend.confirmations.queue = async (options) => {
      const result = await read(options);
      if (linkReady || !result.success) return result;
      return {
        ...result,
        data: result.data.map((item) => ({
          ...item,
          evidenceUrl: undefined,
          evidenceUnavailable: true,
        })),
      };
    };
    const view = renderApp(<QueueScreen />, { backend, path: '/confirmacoes' });
    const retry = await screen.findByRole('button', {
      name: t('parents.queue.tryPhotoAgainOf', { task: 'Arrumar o quarto', kid: 'Lia' }),
    });
    linkReady = true;
    retry.focus();
    await view.user.keyboard('{Enter}');
    const seePhoto = await screen.findByRole('button', {
      name: t('parents.queue.seePhotoOf', { task: 'Arrumar o quarto', kid: 'Lia' }),
    });
    await waitFor(() => expect(document.activeElement).toBe(seePhoto));
  });

  it('says the outcome is unknown when the server failed after the task left the queue', async () => {
    const { backend, tasks, children } = familyWithSubmissions();
    const view = renderApp(<QueueScreen />, { backend, path: '/confirmacoes' });
    const occurrence = [...backend.occurrences.values()].find(
      (entry) => entry.taskId === tasks.homework && entry.childId === children.lia,
    )!;
    await screen.findByText('Lição de casa');
    backend.occurrences.set(occurrence.id, { ...occurrence, status: 'APPROVED' });
    backend.confirmations.decide = () => Promise.resolve(fail(appError('INTERNAL_ERROR', 'boom')));
    await view.user.click(
      await screen.findByRole('button', {
        name: t('parents.queue.approveItem', { task: 'Lição de casa', kid: 'Lia' }),
      }),
    );
    const notice = await screen.findByText(
      t('parents.queue.leftQueueUnknown', { task: 'Lição de casa' }),
    );
    expect(notice.textContent).not.toContain('não foi aplicada');
  });

  it('says the action was not applied when a refusal finds the task gone', async () => {
    const { backend, tasks, children } = familyWithSubmissions();
    const view = renderApp(<QueueScreen />, { backend, path: '/confirmacoes' });
    const occurrence = [...backend.occurrences.values()].find(
      (entry) => entry.taskId === tasks.homework && entry.childId === children.lia,
    )!;
    await screen.findByText('Lição de casa');
    backend.occurrences.set(occurrence.id, { ...occurrence, status: 'PENDING' });
    backend.confirmations.decide = () => Promise.resolve(fail(appError('FORBIDDEN', 'no')));
    await view.user.click(
      await screen.findByRole('button', {
        name: t('parents.queue.approveItem', { task: 'Lição de casa', kid: 'Lia' }),
      }),
    );
    expect(
      await screen.findByText('Lição de casa saiu da fila e a ação não foi aplicada.'),
    ).toBeTruthy();
  });

  it('says that an approval may already have been applied when its answer never came', async () => {
    const { backend, children } = familyWithSubmissions();
    const view = renderApp(<QueueScreen />, { backend, path: '/confirmacoes' });
    await screen.findByText('Lição de casa');
    // The server applies the approval, but its answer is lost.
    const decide = backend.confirmations.decide;
    backend.confirmations.decide = async (input, key) => {
      await decide(input, key);
      return fail(appError('NETWORK_ERROR', 'lost'));
    };
    await view.user.click(
      await screen.findByRole('button', {
        name: t('parents.queue.approveItem', { task: 'Lição de casa', kid: 'Lia' }),
      }),
    );
    const notice = await screen.findByText(/pode já ter sido aplicada/);
    expect(notice.textContent).toContain('Lição de casa');
    expect(backend.balance(children.lia)).toBe(15);
  });

  it('shows an approval refused for being offline in its row at once', async () => {
    const { backend } = familyWithSubmissions();
    const view = renderApp(<QueueScreen />, { backend, path: '/confirmacoes' });
    const decide = backend.confirmations.decide;
    let sent = 0;
    backend.confirmations.decide = (input, key) => {
      sent += 1;
      return decide(input, key);
    };
    onlineManager.setOnline(false);
    try {
      await view.user.click(
        await screen.findByRole('button', {
          name: t('parents.queue.approveItem', { task: 'Lição de casa', kid: 'Lia' }),
        }),
      );
      expect(await screen.findByText(t('errors.NETWORK_ERROR'))).toBeTruthy();
      expect(sent).toBe(0);
    } finally {
      onlineManager.setOnline(true);
    }
  });

  it('refuses a return longer than the limit beside the field', async () => {
    const { backend } = familyWithSubmissions();
    const view = renderApp(<QueueScreen />, { backend, path: '/confirmacoes' });
    await view.user.click(
      await screen.findByRole('button', {
        name: t('parents.queue.returnItem', { task: 'Lição de casa', kid: 'Lia' }),
      }),
    );
    const field = screen.getByLabelText(t('parents.queue.returnLabel'));
    await view.user.type(field, 'a'.repeat(businessRules.returnMessage.maxLength + 1));
    await view.user.click(screen.getByRole('button', { name: t('parents.queue.returnSend') }));
    expect(
      await screen.findByText(
        t('parents.queue.returnTooLong', { max: businessRules.returnMessage.maxLength }),
      ),
    ).toBeTruthy();
    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(document.activeElement).toBe(field);
  });

  it('keeps a valid item on screen in simple mode when the last one leaves', async () => {
    const { backend } = familyWithSubmissions();
    const view = renderApp(<QueueScreen />, {
      backend,
      path: '/confirmacoes',
      complexity: 'simple',
    });
    await view.user.click(await screen.findByRole('button', { name: t('parents.queue.next') }));
    await view.user.click(
      await screen.findByRole('button', {
        name: t('parents.queue.approveItem', { task: 'Desenhar', kid: 'Theo' }),
      }),
    );
    expect(
      await screen.findByText(t('parents.queue.showingOne', { current: 1, total: 1 })),
    ).toBeTruthy();
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    expect(screen.getByRole('button', { name: t('parents.queue.previous') })).toBeTruthy();
  });

  it('opens the evidence photo by its signed link and returns the focus when closed', async () => {
    const { backend, tasks, children } = familyWithSubmissions();
    submit(backend, tasks.tidyRoom, children.lia, { evidencePath: 'lia/room.jpg' });
    const view = renderApp(<QueueScreen />, { backend, path: '/confirmacoes' });
    const seePhoto = await screen.findByRole('button', {
      name: new RegExp(t('parents.queue.seePhoto')),
    });
    await view.user.click(seePhoto);
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByRole('img').getAttribute('src')).toBe('memory://lia/room.jpg');
    await view.user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(document.activeElement).toBe(seePhoto);
  });

  it('reuses the idempotency key when a failed approval is retried, and not for a new action', async () => {
    const { backend, children } = familyWithSubmissions();
    const view = renderApp(<QueueScreen />, { backend, path: '/confirmacoes' });
    const keys: string[] = [];
    const decide = backend.confirmations.decide;
    let failNext = true;
    backend.confirmations.decide = (input, key) => {
      keys.push(key);
      if (failNext) {
        failNext = false;
        return Promise.resolve(fail(appError('NETWORK_ERROR', 'offline')));
      }
      return decide(input, key);
    };
    const homework = t('parents.queue.approveItem', { task: 'Lição de casa', kid: 'Lia' });
    await view.user.click(await screen.findByRole('button', { name: homework }));
    expect(await screen.findByText(t('errors.NETWORK_ERROR'))).toBeTruthy();
    await view.user.click(screen.getByRole('button', { name: homework }));
    await waitFor(() => expect(keys).toHaveLength(2));
    expect(keys[1]).toBe(keys[0]);
    expect(backend.balance(children.lia)).toBe(15);

    await view.user.click(
      await screen.findByRole('button', {
        name: t('parents.queue.approveItem', { task: 'Desenhar', kid: 'Theo' }),
      }),
    );
    await waitFor(() => expect(keys).toHaveLength(3));
    expect(keys[2]).not.toBe(keys[0]);
  });

  it('keeps the key of an approval whose answer is unknown, even when the server failed', async () => {
    const { backend } = familyWithSubmissions();
    const view = renderApp(<QueueScreen />, { backend, path: '/confirmacoes' });
    const keys: string[] = [];
    const decide = backend.confirmations.decide;
    let failNext = true;
    backend.confirmations.decide = (input, key) => {
      keys.push(key);
      if (failNext) {
        failNext = false;
        return Promise.resolve(fail(appError('REMOTE_ERROR', 'unavailable')));
      }
      return decide(input, key);
    };
    const homework = t('parents.queue.approveItem', { task: 'Lição de casa', kid: 'Lia' });
    await view.user.click(await screen.findByRole('button', { name: homework }));
    await screen.findByText(t('errors.REMOTE_ERROR'));
    await view.user.click(screen.getByRole('button', { name: homework }));
    await waitFor(() => expect(keys).toHaveLength(2));
    expect(keys[1]).toBe(keys[0]);
  });

  it('clears the error of a row as soon as a new approval of it starts', async () => {
    const { backend } = familyWithSubmissions();
    const view = renderApp(<QueueScreen />, { backend, path: '/confirmacoes' });
    const decide = backend.confirmations.decide;
    let attempts = 0;
    backend.confirmations.decide = (input, key) => {
      attempts += 1;
      if (attempts === 1) return Promise.resolve(fail(appError('REMOTE_ERROR', 'unavailable')));
      return new Promise(() => undefined) as ReturnType<typeof decide>;
    };
    const homework = t('parents.queue.approveItem', { task: 'Lição de casa', kid: 'Lia' });
    await view.user.click(await screen.findByRole('button', { name: homework }));
    expect(await screen.findByText(t('errors.REMOTE_ERROR'))).toBeTruthy();
    await view.user.click(screen.getByRole('button', { name: homework }));
    await waitFor(() => expect(attempts).toBe(2));
    expect(screen.queryByText(t('errors.REMOTE_ERROR'))).toBeNull();
  });

  it('reads the queue again after a failed approval, so the row shows its real state', async () => {
    const { backend } = familyWithSubmissions();
    const view = renderApp(<QueueScreen />, { backend, path: '/confirmacoes' });
    await screen.findByText('Lição de casa');
    let reads = 0;
    const queue = backend.confirmations.queue;
    backend.confirmations.queue = (options) => {
      reads += 1;
      return queue(options);
    };
    const decide = backend.confirmations.decide;
    backend.confirmations.decide = () =>
      Promise.resolve(fail(appError('NETWORK_ERROR', 'offline')));
    await view.user.click(
      screen.getByRole('button', {
        name: t('parents.queue.approveItem', { task: 'Lição de casa', kid: 'Lia' }),
      }),
    );
    await waitFor(() => expect(reads).toBeGreaterThan(0));
    backend.confirmations.decide = decide;
  });

  it('asks for a fresh photo link when the signed one has expired', async () => {
    const { backend, tasks, children } = familyWithSubmissions();
    submit(backend, tasks.tidyRoom, children.lia, { evidencePath: 'lia/room.jpg' });
    const view = renderApp(<QueueScreen />, { backend, path: '/confirmacoes' });
    await view.user.click(
      await screen.findByRole('button', { name: new RegExp(t('parents.queue.seePhoto')) }),
    );
    let reads = 0;
    const queue = backend.confirmations.queue;
    backend.confirmations.queue = (options) => {
      reads += 1;
      return queue(options);
    };
    const image = within(screen.getByRole('dialog')).getByRole('img');
    expect(image.getAttribute('referrerpolicy')).toBe('no-referrer');
    fireEvent.error(image);
    await waitFor(() => expect(reads).toBeGreaterThan(0));
  });

  it('retries the photo link once on its own, then says it failed and offers to try again', async () => {
    const { backend, tasks, children } = familyWithSubmissions();
    submit(backend, tasks.tidyRoom, children.lia, { evidencePath: 'lia/room.jpg' });
    const view = renderApp(<QueueScreen />, { backend, path: '/confirmacoes' });
    await view.user.click(
      await screen.findByRole('button', { name: new RegExp(t('parents.queue.seePhoto')) }),
    );
    let reads = 0;
    const queue = backend.confirmations.queue;
    backend.confirmations.queue = (options) => {
      reads += 1;
      return queue(options);
    };
    fireEvent.error(within(screen.getByRole('dialog')).getByRole('img'));
    await waitFor(() => expect(reads).toBe(1));
    fireEvent.error(within(screen.getByRole('dialog')).getByRole('img'));
    expect(await screen.findByText(t('parents.queue.photoUnavailable'))).toBeTruthy();
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(reads).toBe(1);
    await view.user.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: t('common.actions.tryAgain'),
      }),
    );
    await waitFor(() => expect(reads).toBe(2));
    // The retry keeps the focus inside the dialog, so Escape and the focus trap keep working.
    const image = await within(screen.getByRole('dialog')).findByRole('img');
    await waitFor(() => expect(document.activeElement).toBe(image));
  });

  it('mounts the new image only after the fresh link has arrived', async () => {
    const { backend, tasks, children } = familyWithSubmissions();
    submit(backend, tasks.tidyRoom, children.lia, { evidencePath: 'lia/room.jpg' });
    const view = renderApp(<QueueScreen />, { backend, path: '/confirmacoes' });
    await view.user.click(
      await screen.findByRole('button', { name: new RegExp(t('parents.queue.seePhoto')) }),
    );
    let reads = 0;
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const queue = backend.confirmations.queue;
    backend.confirmations.queue = async (options) => {
      reads += 1;
      await gate;
      return queue(options);
    };
    const first = within(screen.getByRole('dialog')).getByRole('img');
    fireEvent.error(first);
    await waitFor(() => expect(reads).toBe(1));
    // The refetch is still pending: the broken link must not be replaced by a remount yet.
    expect(within(screen.getByRole('dialog')).getByRole('img')).toBe(first);
    release();
    await waitFor(() =>
      expect(within(screen.getByRole('dialog')).getByRole('img')).not.toBe(first),
    );
    expect(screen.queryByText(t('parents.queue.photoUnavailable'))).toBeNull();
  });

  it('says a batch task that is no longer there left the queue, and does not ask to try it again', async () => {
    const { backend, theoId } = familyWithSubmissions();
    const view = renderApp(<QueueScreen />, { backend, path: '/confirmacoes' });
    await screen.findByRole('button', {
      name: t('parents.queue.approveItem', { task: 'Desenhar', kid: 'Theo' }),
    });
    // The drawing was archived with its child after the queue was shown.
    const approveBatch = backend.confirmations.approveBatch;
    backend.confirmations.approveBatch = async (ids, key) => {
      const result = await approveBatch(ids, key);
      if (!result.success) return result;
      return {
        ...result,
        data: result.data.map((item) =>
          item.occurrenceId === theoId
            ? { ...item, outcome: 'FAILED' as const, errorCode: 'NOT_FOUND' }
            : item,
        ),
      };
    };
    await view.user.click(screen.getByRole('button', { name: t('parents.queue.selectAll') }));
    await view.user.click(
      screen.getByRole('button', { name: t('parents.queue.approveSelected', { count: 2 }) }),
    );
    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toContain(
        t('parents.queue.batchLeftQueue', { tasks: 'Desenhar (Theo)' }),
      ),
    );
    expect(screen.getByRole('status').textContent).not.toContain(
      t('parents.queue.batchFailed', { tasks: 'Desenhar (Theo)' }),
    );
  });

  it('says a failed task that already left the queue, and does not ask to try it again', async () => {
    const { backend, theoId } = familyWithSubmissions();
    const view = renderApp(<QueueScreen />, { backend, path: '/confirmacoes' });
    await screen.findByRole('button', {
      name: t('parents.queue.approveItem', { task: 'Desenhar', kid: 'Theo' }),
    });
    // Another guardian returns the drawing after the queue was shown.
    backend.occurrences.set(theoId, { ...backend.occurrences.get(theoId)!, status: 'RETURNED' });
    await view.user.click(screen.getByRole('button', { name: t('parents.queue.selectAll') }));
    await view.user.click(
      screen.getByRole('button', { name: t('parents.queue.approveSelected', { count: 2 }) }),
    );
    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toContain(
        t('parents.queue.batchLeftQueue', { tasks: 'Desenhar (Theo)' }),
      ),
    );
    expect(screen.getByRole('status').textContent).not.toContain(
      t('parents.queue.batchFailed', { tasks: 'Desenhar (Theo)' }),
    );
  });

  it('names an item of the batch that the server gave no answer for', async () => {
    const { backend, children, tasks, theoId } = familyWithSubmissions();
    submit(backend, tasks.tidyRoom, children.lia);
    const view = renderApp(<QueueScreen />, { backend, path: '/confirmacoes' });
    await screen.findByText('Desenhar');
    const approveBatch = backend.confirmations.approveBatch;
    backend.confirmations.approveBatch = async (ids, key) => {
      const result = await approveBatch(ids, key);
      if (!result.success) return result;
      return { ...result, data: result.data.filter((item) => item.occurrenceId !== theoId) };
    };
    await view.user.click(screen.getByRole('button', { name: t('parents.queue.selectAll') }));
    await view.user.click(
      screen.getByRole('button', { name: t('parents.queue.approveSelected', { count: 3 }) }),
    );
    expect(await screen.findByText(/Não foi possível aprovar: Desenhar \(Theo\)\./)).toBeTruthy();
  });

  it('does not select again a task that left the queue and came back resubmitted', async () => {
    const { backend, tasks, children, liaId } = familyWithSubmissions();
    function Realtime() {
      useFamilyRealtime(backend.familyId);
      return null;
    }
    const view = renderApp(
      <>
        <Realtime />
        <QueueScreen />
      </>,
      { backend, path: '/confirmacoes' },
    );
    const box = await screen.findByRole('checkbox', {
      name: t('parents.queue.selectItem', { task: 'Lição de casa', kid: 'Lia' }),
    });
    await view.user.click(box);
    expect((box as HTMLInputElement).checked).toBe(true);

    // The task leaves the queue, then comes back with a new submission.
    backend.occurrences.set(liaId, { ...backend.occurrences.get(liaId)!, status: 'PENDING' });
    backend.emit({ topic: 'occurrence', type: 'UPDATE' });
    await waitFor(() => expect(screen.queryByText('Lição de casa')).toBeNull());
    submit(backend, tasks.homework, children.lia);
    backend.submittedAtOf.set(liaId, '2030-01-07T09:00:00.000Z');
    backend.emit({ topic: 'occurrence', type: 'UPDATE' });

    const again = await screen.findByRole('checkbox', {
      name: t('parents.queue.selectItem', { task: 'Lição de casa', kid: 'Lia' }),
    });
    expect((again as HTMLInputElement).checked).toBe(false);
  });

  it('does not reopen a photo whose row left the queue and came back by realtime', async () => {
    const { backend, tasks, children } = familyWithSubmissions();
    const tidyId = submit(backend, tasks.tidyRoom, children.lia, { evidencePath: 'lia/room.jpg' });
    function Realtime() {
      useFamilyRealtime(backend.familyId);
      return null;
    }
    const view = renderApp(
      <>
        <Realtime />
        <QueueScreen />
      </>,
      { backend, path: '/confirmacoes' },
    );
    await view.user.click(
      await screen.findByRole('button', { name: new RegExp(t('parents.queue.seePhoto')) }),
    );
    expect(screen.getByRole('dialog')).toBeTruthy();

    // With the photo still open, the task is decided elsewhere, then it is submitted again with its photo.
    const row = backend.occurrences.get(tidyId)!;
    backend.occurrences.set(tidyId, { ...row, status: 'APPROVED' });
    backend.emit({ topic: 'occurrence', type: 'UPDATE' });
    await waitFor(() => expect(screen.queryByText('Arrumar o quarto')).toBeNull());
    backend.occurrences.set(tidyId, { ...row, status: 'SUBMITTED' });
    backend.emit({ topic: 'occurrence', type: 'UPDATE' });
    await screen.findByText('Arrumar o quarto');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('shows the empty state when nothing waits', async () => {
    const { backend } = guardianBackend();
    renderApp(<QueueScreen />, { backend, path: '/confirmacoes' });
    expect(await screen.findByText(t('parents.queue.empty'))).toBeTruthy();
  });

  it('offers a retry when the queue cannot be loaded', async () => {
    const { backend } = familyWithSubmissions();
    const queue = backend.confirmations.queue;
    backend.confirmations.queue = async () => fail(appError('NETWORK_ERROR', 'offline'));
    const view = renderApp(<QueueScreen />, { backend, path: '/confirmacoes' });
    expect(await screen.findByText(t('errors.NETWORK_ERROR'))).toBeTruthy();
    backend.confirmations.queue = queue;
    await view.user.click(screen.getByRole('button', { name: t('common.actions.tryAgain') }));
    expect(await screen.findByText('Lição de casa')).toBeTruthy();
  });

  it('shows one item at a time in simple mode', async () => {
    const { backend } = familyWithSubmissions();
    renderApp(<QueueScreen />, { backend, path: '/confirmacoes', complexity: 'simple' });
    expect(
      await screen.findByText(t('parents.queue.showingOne', { current: 1, total: 2 })),
    ).toBeTruthy();
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
  });

  it('has no accessibility violations', async () => {
    const { backend } = familyWithSubmissions();
    const view = renderApp(<QueueScreen />, { backend, path: '/confirmacoes' });
    await screen.findByText('Lição de casa');
    await expectNoAxeViolations(view.container);
  });
});
