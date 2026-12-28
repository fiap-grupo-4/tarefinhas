// @vitest-environment jsdom
import { appError } from '@app/application';
import type { InMemoryBackend, SampleFamily } from '@app/application/testing';
import { fail } from '@app/domain';
import { t } from '@app/i18n';
import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { expectNoAxeViolations, guardianBackend, renderApp } from '@/testing/render';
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

describe('confirmation queue', () => {
  it('approves one item with one press and credits its points', async () => {
    const { backend, children } = familyWithSubmissions();
    const view = renderApp(<QueueScreen />, { backend, path: '/confirmacoes' });
    const homework = t('parents.queue.approveItem', { task: 'Lição de casa', kid: 'Lia' });
    await view.user.click(await screen.findByRole('button', { name: homework }));
    expect(await screen.findByText(/Lição de casa aprovada/)).toBeTruthy();
    await waitFor(() => expect(screen.queryByRole('button', { name: homework })).toBeNull());
    expect(backend.balance(children.lia)).toBe(15);
  });

  it('approves a selected batch, showing the result of each item', async () => {
    const { backend, children, tasks, theoId } = familyWithSubmissions();
    const extraId = submit(backend, tasks.tidyRoom, children.lia);
    const view = renderApp(<QueueScreen />, { backend, path: '/confirmacoes' });
    await screen.findByRole('button', {
      name: t('parents.queue.approveItem', { task: 'Lição de casa', kid: 'Lia' }),
    });

    // Another guardian approves one of them after the queue was shown.
    backend.occurrences.set(extraId, { ...backend.occurrences.get(extraId)!, status: 'APPROVED' });
    // The API fails one item of the batch.
    const approveBatch = backend.confirmations.approveBatch;
    backend.confirmations.approveBatch = async (ids, key) => {
      const result = await approveBatch(
        ids.filter((id) => id !== theoId),
        key,
      );
      if (!result.success) return result;
      return {
        ...result,
        data: [
          ...result.data,
          { occurrenceId: theoId, outcome: 'FAILED' as const, errorCode: 'INTERNAL_ERROR' },
        ],
      };
    };

    await view.user.click(screen.getByRole('button', { name: t('parents.queue.selectAll') }));
    await view.user.click(
      screen.getByRole('button', { name: t('parents.queue.approveSelected', { count: 3 }) }),
    );

    expect(await screen.findByText(/1 aprovadas agora/)).toBeTruthy();
    expect(screen.getByText(/já estavam aprovadas por outro responsável/)).toBeTruthy();
    const failed = await waitFor(() => rowOf('Desenhar'));
    expect(within(failed).getByText(t('parents.queue.itemFailed'))).toBeTruthy();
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
