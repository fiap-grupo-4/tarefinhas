// @vitest-environment jsdom
import { appError } from '@app/application';
import { fail, ok } from '@app/domain';
import { t } from '@app/i18n';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { onlineManager } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { useSignOut } from '@/shared';
import { queryKeys } from '@/shared/query-keys';
import { expectNoAxeViolations, guardianBackend, renderApp } from '@/testing/render';
import { EditTaskScreen, NewTaskScreen, TasksScreen } from '.';

/** The edit page as Next renders it: one screen instance that reads the query on every navigation. */
function EditPage({ taskId }: { taskId: string }) {
  const pendencies = useSearchParams().get('pendencias') ?? undefined;
  return <EditTaskScreen taskId={taskId} pendencies={pendencies} />;
}

/** A host that can leave: the screen unmounts, the providers (toasts) stay, as in the app. */
function ListHost() {
  const [shown, setShown] = useState(true);
  return (
    <>
      {shown ? <TasksScreen /> : null}
      <button type="button" onClick={() => setShown(false)}>
        Sair da tela
      </button>
    </>
  );
}

function EditHost({ taskId }: { taskId: string }) {
  const [shown, setShown] = useState(true);
  return (
    <>
      {shown ? <EditPage taskId={taskId} /> : null}
      <button type="button" onClick={() => setShown(false)}>
        Sair da tela
      </button>
    </>
  );
}

function EditPageWithSignOut({ taskId }: { taskId: string }) {
  const signOut = useSignOut();
  return (
    <>
      <EditPage taskId={taskId} />
      <button type="button" onClick={signOut}>
        Sair da conta
      </button>
    </>
  );
}

// The label may carry the required mark, so only its start is matched.
const nameField = () =>
  screen.findByLabelText(new RegExp(`^${escape(t('parents.tasks.nameRequired'))}`));
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const field = (label: string) => screen.getByLabelText(label);
const radio = (name: string) => screen.getByRole('radio', { name });
const button = (name: string) => screen.getByRole('button', { name });
const saveButton = () => screen.findByRole('button', { name: t('parents.tasks.save') });
const archiveButton = async (title: string) =>
  (
    await screen.findAllByRole('button', { name: t('parents.tasks.archiveName', { title }) })
  )[0] as HTMLElement;
const increasePoints = () => button(t('parents.tasks.pointsIncrease'));

describe('task list', () => {
  it('lists the tasks by child and filters them by one child', async () => {
    const { backend } = guardianBackend();
    const view = renderApp(<TasksScreen />, { backend, path: '/tarefas' });
    expect((await screen.findAllByText('Escovar os dentes')).length).toBeGreaterThan(0);
    await expectNoAxeViolations(view.container);

    await view.user.click(button('Lia'));
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(['Lia']);
    expect(button('Lia').getAttribute('aria-pressed')).toBe('true');
    expect(screen.queryByRole('heading', { name: 'Theo' })).toBeNull();
  });

  it('names each row action after its task and says the changes sentence once', async () => {
    const { backend } = guardianBackend();
    renderApp(<TasksScreen />, { backend, path: '/tarefas' });
    expect(
      (await screen.findAllByRole('button', { name: 'Editar Escovar os dentes' })).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByRole('button', { name: 'Arquivar Escovar os dentes' }).length,
    ).toBeGreaterThan(0);
    expect(screen.getAllByText(/valem para as próximas vezes/)).toHaveLength(1);
  });

  it('keeps the archive dialog open and announces a refused archive', async () => {
    const { backend } = guardianBackend();
    vi.spyOn(backend.commands, 'syncTaskOccurrences').mockResolvedValue(
      fail(appError('REMOTE_ERROR', 'down')),
    );
    const archive = vi
      .spyOn(backend.taskRepository, 'save')
      .mockResolvedValueOnce(fail(appError('CONFLICT', 'changed')));
    const view = renderApp(<TasksScreen />, { backend, path: '/tarefas' });
    await view.user.click(await archiveButton('Lição de casa'));
    await view.user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: t('parents.tasks.archive') }),
    );

    expect(await within(screen.getByRole('dialog')).findByText(t('errors.CONFLICT'))).toBeTruthy();
    expect(archive).toHaveBeenCalledOnce();
  });

  it('keeps the focus on the archive button and Escape working while the archive runs and after it fails', async () => {
    const { backend } = guardianBackend();
    let release: () => void = () => {};
    const held = new Promise<Awaited<ReturnType<typeof backend.taskRepository.save>>>((resolve) => {
      release = () => resolve(fail(appError('CONFLICT', 'changed')));
    });
    const archive = vi.spyOn(backend.taskRepository, 'save').mockImplementationOnce(() => held);
    const view = renderApp(<TasksScreen />, { backend, path: '/tarefas' });
    await view.user.click(await archiveButton('Lição de casa'));
    const dialog = within(screen.getByRole('dialog'));
    const confirm = dialog.getByRole('button', { name: t('parents.tasks.archive') });

    await view.user.click(confirm);
    await waitFor(() => expect(archive).toHaveBeenCalledOnce());
    expect(document.activeElement).toBe(confirm);
    await view.user.keyboard('{Enter}');
    expect(archive).toHaveBeenCalledOnce();

    release();
    expect(await dialog.findByText(t('errors.CONFLICT'))).toBeTruthy();
    expect(document.activeElement).toBe(confirm);
    await view.user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('sends nothing for an archive pressed offline, and nothing when the network comes back', async () => {
    const { backend } = guardianBackend();
    const save = vi.spyOn(backend.taskRepository, 'save');
    const view = renderApp(<TasksScreen />, { backend, path: '/tarefas' });
    await view.user.click(await archiveButton('Lição de casa'));
    const dialog = within(screen.getByRole('dialog'));
    onlineManager.setOnline(false);
    try {
      await view.user.click(dialog.getByRole('button', { name: t('parents.tasks.archive') }));
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(save).not.toHaveBeenCalled();
      expect(await dialog.findByText(t('errors.NETWORK_ERROR'))).toBeTruthy();
    } finally {
      onlineManager.setOnline(true);
    }
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(save).not.toHaveBeenCalled();
    const homework = [...backend.tasks.values()].find(
      (entry) => entry.task.title === 'Lição de casa',
    );
    expect(homework?.task.archived).toBe(false);
  });

  it('sends one archive for two presses before the screen redraws', async () => {
    const { backend } = guardianBackend();
    let release: () => void = () => {};
    const held = new Promise<Awaited<ReturnType<typeof backend.taskRepository.save>>>((resolve) => {
      release = () => resolve(fail(appError('CONFLICT', 'changed')));
    });
    const save = vi.spyOn(backend.taskRepository, 'save').mockImplementation(() => held);
    const view = renderApp(<TasksScreen />, { backend, path: '/tarefas' });
    await view.user.click(await archiveButton('Lição de casa'));
    const confirm = within(screen.getByRole('dialog')).getByRole('button', {
      name: t('parents.tasks.archive'),
    });

    act(() => {
      fireEvent.click(confirm);
      fireEvent.click(confirm);
    });

    await waitFor(() => expect(save).toHaveBeenCalled());
    expect(save).toHaveBeenCalledOnce();
    release();
  });

  it('moves the focus to the heading after an archive, because the row it was on has gone', async () => {
    const { backend } = guardianBackend();
    const view = renderApp(<TasksScreen />, { backend, path: '/tarefas' });
    await view.user.click(await archiveButton('Lição de casa'));
    await view.user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: t('parents.tasks.archive') }),
    );

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(document.activeElement?.tagName).toBe('H1'));
  });

  it('says nothing when the read of a cancelled archive fails after the same task was archived again', async () => {
    const { backend } = guardianBackend();
    let release: () => void = () => {};
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    vi.spyOn(backend.taskRepository, 'get').mockImplementationOnce(async () => {
      await held;
      return fail(appError('NETWORK_ERROR', 'The response was lost'));
    });
    const view = renderApp(<TasksScreen />, { backend, path: '/tarefas' });
    await view.user.click(await archiveButton('Lição de casa'));
    await view.user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: t('parents.tasks.archive') }),
    );
    await waitFor(() => expect(backend.taskRepository.get).toHaveBeenCalled());
    await view.user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: t('common.actions.cancel') }),
    );
    await view.user.click(await archiveButton('Lição de casa'));
    await view.user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: t('parents.tasks.archive') }),
    );
    expect(await screen.findByText(t('parents.tasks.archivedToast'))).toBeTruthy();

    release();
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));

    expect(screen.queryByText(t('errors.NETWORK_ERROR'), { exact: false })).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('sends the archive of a task again when it is pressed after its earlier dialog was cancelled', async () => {
    const { backend } = guardianBackend();
    const stored = backend.taskRepository.get.bind(backend.taskRepository);
    let release: () => void = () => {};
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    const read = vi.spyOn(backend.taskRepository, 'get').mockImplementationOnce(async (id) => {
      await held;
      return stored(id);
    });
    const save = vi.spyOn(backend.taskRepository, 'save');
    const view = renderApp(<TasksScreen />, { backend, path: '/tarefas' });
    await view.user.click(await archiveButton('Lição de casa'));
    await view.user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: t('parents.tasks.archive') }),
    );
    await waitFor(() => expect(read).toHaveBeenCalled());
    await view.user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: t('common.actions.cancel') }),
    );

    await view.user.click(await archiveButton('Lição de casa'));
    await view.user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: t('parents.tasks.archive') }),
    );

    expect(await screen.findByText(t('parents.tasks.archivedToast'))).toBeTruthy();
    release();
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
    expect(save).toHaveBeenCalledOnce();
  });

  it('does not send the archive of a task whose read answers after its dialog was closed', async () => {
    const { backend, tasks } = guardianBackend();
    const stored = backend.taskRepository.get.bind(backend.taskRepository);
    let release: () => void = () => {};
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    const read = vi.spyOn(backend.taskRepository, 'get').mockImplementationOnce(async (id) => {
      await held;
      return stored(id);
    });
    const save = vi.spyOn(backend.taskRepository, 'save');
    const view = renderApp(<TasksScreen />, { backend, path: '/tarefas' });
    await view.user.click(await archiveButton('Lição de casa'));
    await view.user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: t('parents.tasks.archive') }),
    );
    await waitFor(() => expect(read).toHaveBeenCalled());
    await view.user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: t('common.actions.cancel') }),
    );

    release();
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));

    expect(save).not.toHaveBeenCalled();
    expect(tasks.homework).toBeTruthy();
  });

  it('says the archive result when its save was already sent before the dialog was closed', async () => {
    const { backend } = guardianBackend();
    const stored = backend.taskRepository.save.bind(backend.taskRepository);
    let release: () => void = () => {};
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    const save = vi
      .spyOn(backend.taskRepository, 'save')
      .mockImplementationOnce(async (...args) => {
        await held;
        return stored(...args);
      });
    const view = renderApp(<TasksScreen />, { backend, path: '/tarefas' });
    await view.user.click(await archiveButton('Lição de casa'));
    await view.user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: t('parents.tasks.archive') }),
    );
    await waitFor(() => expect(save).toHaveBeenCalledOnce());
    await view.user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: t('common.actions.cancel') }),
    );

    release();

    expect(
      await screen.findByText(t('parents.tasks.archivedToastNamed', { title: 'Lição de casa' })),
    ).toBeTruthy();
    await waitFor(() => expect(screen.queryByText('Lição de casa')).toBeNull());
    await waitFor(() => expect(document.activeElement?.tagName).toBe('H1'));
  });

  it('archives a second task while the first one still answers, and says each result', async () => {
    const { backend } = guardianBackend();
    let release: () => void = () => {};
    const held = new Promise<Awaited<ReturnType<typeof backend.taskRepository.save>>>((resolve) => {
      release = () => resolve(fail(appError('CONFLICT', 'changed')));
    });
    const save = vi.spyOn(backend.taskRepository, 'save').mockImplementationOnce(() => held);
    const view = renderApp(<TasksScreen />, { backend, path: '/tarefas' });
    await view.user.click(await archiveButton('Lição de casa'));
    await view.user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: t('parents.tasks.archive') }),
    );
    await waitFor(() => expect(save).toHaveBeenCalledOnce());
    await view.user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: t('common.actions.cancel') }),
    );

    await view.user.click(await archiveButton('Escovar os dentes'));
    await view.user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: t('parents.tasks.archive') }),
    );

    await waitFor(() => expect(save).toHaveBeenCalledTimes(2));
    expect(await screen.findByText(t('parents.tasks.archivedToast'))).toBeTruthy();
    release();
    expect(
      await screen.findByText(
        t('parents.tasks.failedFor', { title: 'Lição de casa', reason: t('errors.CONFLICT') }),
      ),
    ).toBeTruthy();
  });

  it('keeps the focus on the next dialog when an earlier archive answers after its own dialog closed', async () => {
    const { backend } = guardianBackend();
    const stored = backend.taskRepository.save.bind(backend.taskRepository);
    let release: () => void = () => {};
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    vi.spyOn(backend.taskRepository, 'save').mockImplementationOnce(async (...args) => {
      await held;
      return stored(...args);
    });
    const view = renderApp(<TasksScreen />, { backend, path: '/tarefas' });
    await view.user.click(await archiveButton('Lição de casa'));
    await view.user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: t('parents.tasks.archive') }),
    );
    await view.user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: t('common.actions.cancel') }),
    );
    release();
    await waitFor(() => expect(screen.queryByText('Lição de casa')).toBeNull());

    await view.user.click(await archiveButton('Escovar os dentes'));
    await view.user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: t('common.actions.cancel') }),
    );

    expect(document.activeElement).toBe(await archiveButton('Escovar os dentes'));
  });

  it('names the task when its archive fails after its dialog was closed', async () => {
    const { backend } = guardianBackend();
    let release: () => void = () => {};
    const held = new Promise<Awaited<ReturnType<typeof backend.taskRepository.save>>>((resolve) => {
      release = () => resolve(fail(appError('CONFLICT', 'changed')));
    });
    vi.spyOn(backend.taskRepository, 'save').mockImplementationOnce(() => held);
    const view = renderApp(<TasksScreen />, { backend, path: '/tarefas' });
    await view.user.click(await archiveButton('Lição de casa'));
    await view.user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: t('parents.tasks.archive') }),
    );
    await view.user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: t('common.actions.cancel') }),
    );

    release();

    expect(
      await screen.findByText(
        t('parents.tasks.failedFor', { title: 'Lição de casa', reason: t('errors.CONFLICT') }),
      ),
    ).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('shows the empty state when the family has no tasks', async () => {
    const { backend } = guardianBackend();
    backend.tasks.clear();
    renderApp(<TasksScreen />, { backend, path: '/tarefas' });
    expect(await screen.findByText(t('parents.tasks.empty'))).toBeTruthy();
  });

  it('offers a retry when the tasks cannot be loaded', async () => {
    const { backend } = guardianBackend();
    const list = backend.taskRepository.list;
    backend.taskRepository.list = async () => fail(appError('NETWORK_ERROR', 'offline'));
    const view = renderApp(<TasksScreen />, { backend, path: '/tarefas' });
    expect(await screen.findByText(t('errors.NETWORK_ERROR'))).toBeTruthy();
    backend.taskRepository.list = list;
    await view.user.click(button(t('common.actions.tryAgain')));
    expect((await screen.findAllByText('Escovar os dentes')).length).toBeGreaterThan(0);
  });

  it('archives a task after a confirmation and removes its upcoming occurrences', async () => {
    const { backend, tasks } = guardianBackend();
    const view = renderApp(<TasksScreen />, { backend, path: '/tarefas' });
    await view.user.click(await archiveButton('Lição de casa'));
    const dialog = screen.getByRole('dialog');
    await view.user.click(within(dialog).getByRole('button', { name: t('parents.tasks.archive') }));

    await waitFor(() => expect(screen.queryByText('Lição de casa')).toBeNull());
    expect(backend.tasks.get(tasks.homework)?.task.archived).toBe(true);
    const upcoming = [...backend.occurrences.values()].filter(
      (occurrence) => occurrence.taskId === tasks.homework && occurrence.status === 'PENDING',
    );
    expect(upcoming).toEqual([]);
  });

  it('says the archive is not finished when the upcoming occurrences could not be removed', async () => {
    const { backend, tasks } = guardianBackend();
    const sync = vi
      .spyOn(backend.commands, 'syncTaskOccurrences')
      .mockResolvedValueOnce(fail(appError('REMOTE_ERROR', 'down')));
    const view = renderApp(<TasksScreen />, { backend, path: '/tarefas' });
    await view.user.click(await archiveButton('Lição de casa'));
    await view.user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: t('parents.tasks.archive') }),
    );

    expect(
      await screen.findByText(t('parents.tasks.pendingSyncArchive', { title: 'Lição de casa' })),
    ).toBeTruthy();
    expect(backend.tasks.get(tasks.homework)?.task.archived).toBe(true);
    await view.user.click(button(t('parents.tasks.retrySync')));
    await waitFor(() =>
      expect(
        screen.queryByText(t('parents.tasks.pendingSyncArchive', { title: 'Lição de casa' })),
      ).toBeNull(),
    );
    expect(sync).toHaveBeenCalledTimes(2);
  });
});

describe('task list recovery', () => {
  it('keeps a task visible under its archived child', async () => {
    const { backend, tasks, children } = guardianBackend();
    const theo = backend.children.get(children.theo);
    const entry = backend.tasks.get(tasks.homework);
    if (!theo || !entry) throw new Error('The sample family is missing');
    backend.children.set(theo.id, { ...theo, archived: true });
    backend.tasks.set(tasks.homework, { ...entry, childIds: [children.theo] });

    renderApp(<TasksScreen />, { backend, path: '/tarefas' });

    expect(await screen.findByText('Lição de casa')).toBeTruthy();
    expect(
      screen.getByRole('heading', {
        name: t('parents.tasks.archivedChild', { name: theo.nickname }),
      }),
    ).toBeTruthy();
  });

  it('says when the chosen child has no tasks', async () => {
    const { backend, tasks, children } = guardianBackend();
    const theo = backend.children.get(children.theo);
    if (!theo) throw new Error('The sample child is missing');
    for (const [id, entry] of backend.tasks) {
      backend.tasks.set(id, { ...entry, childIds: [children.lia] });
    }
    const view = renderApp(<TasksScreen />, { backend, path: '/tarefas' });
    await view.user.click(await screen.findByRole('button', { name: theo.nickname }));

    expect(
      await screen.findByText(t('parents.tasks.childEmpty', { name: theo.nickname })),
    ).toBeTruthy();
  });

  it('shows a failed retry of the sync instead of leaving the banner as it was', async () => {
    const { backend } = guardianBackend();
    vi.spyOn(backend.commands, 'syncTaskOccurrences').mockResolvedValue(
      fail(appError('REMOTE_ERROR', 'down')),
    );
    const view = renderApp(<TasksScreen />, { backend, path: '/tarefas' });
    await view.user.click(await archiveButton('Lição de casa'));
    await view.user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: t('parents.tasks.archive') }),
    );
    await view.user.click(
      await screen.findByRole('button', { name: t('parents.tasks.retrySync') }),
    );

    expect(
      await screen.findByText(
        t('parents.tasks.failedFor', { title: 'Lição de casa', reason: t('errors.REMOTE_ERROR') }),
      ),
    ).toBeTruthy();
  });

  it('keeps one retry for each task whose sync is still pending', async () => {
    const { backend } = guardianBackend();
    vi.spyOn(backend.commands, 'syncTaskOccurrences').mockResolvedValue(
      fail(appError('REMOTE_ERROR', 'down')),
    );
    const view = renderApp(<TasksScreen />, { backend, path: '/tarefas' });
    await view.user.click(await archiveButton('Lição de casa'));
    await view.user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: t('parents.tasks.archive') }),
    );
    await view.user.click(await archiveButton('Escovar os dentes'));
    await view.user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: t('parents.tasks.archive') }),
    );

    expect(
      await screen.findAllByRole('button', { name: t('parents.tasks.retrySync') }),
    ).toHaveLength(2);
  });

  it('sends one sync for two presses of retry before the list redraws', async () => {
    const { backend } = guardianBackend();
    const sync = vi
      .spyOn(backend.commands, 'syncTaskOccurrences')
      .mockResolvedValueOnce(fail(appError('REMOTE_ERROR', 'down')));
    let release: () => void = () => {};
    sync.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          release = () => resolve(ok({ created: 0, updated: 0, removed: 0 }));
        }),
    );
    const view = renderApp(<TasksScreen />, { backend, path: '/tarefas' });
    await view.user.click(await archiveButton('Lição de casa'));
    await view.user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: t('parents.tasks.archive') }),
    );
    const retry = await screen.findByRole('button', { name: t('parents.tasks.retrySync') });

    await view.user.dblClick(retry);

    expect(sync).toHaveBeenCalledTimes(2);
    release();
  });

  it('keeps one failure banner for a task whose retry fails again', async () => {
    const { backend } = guardianBackend();
    vi.spyOn(backend.commands, 'syncTaskOccurrences').mockResolvedValue(
      fail(appError('REMOTE_ERROR', 'down')),
    );
    const view = renderApp(<TasksScreen />, { backend, path: '/tarefas' });
    await view.user.click(await archiveButton('Lição de casa'));
    await view.user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: t('parents.tasks.archive') }),
    );
    const failed = t('parents.tasks.failedFor', {
      title: 'Lição de casa',
      reason: t('errors.REMOTE_ERROR'),
    });
    await view.user.click(
      await screen.findByRole('button', { name: t('parents.tasks.retrySync') }),
    );
    await screen.findByText(failed);
    await view.user.click(button(t('parents.tasks.retrySync')));

    await waitFor(() => expect(screen.getAllByText(failed)).toHaveLength(1));
  });

  it('says a pending sync that arrives after the guardian left the list in a toast', async () => {
    const { backend } = guardianBackend();
    let release: () => void = () => {};
    const held = new Promise<Awaited<ReturnType<typeof backend.commands.syncTaskOccurrences>>>(
      (resolve) => {
        release = () => resolve(fail(appError('REMOTE_ERROR', 'down')));
      },
    );
    const sync = vi
      .spyOn(backend.commands, 'syncTaskOccurrences')
      .mockImplementationOnce(() => held);
    const view = renderApp(<ListHost />, { backend, path: '/tarefas' });
    await view.user.click(await archiveButton('Lição de casa'));
    await view.user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: t('parents.tasks.archive') }),
    );
    await waitFor(() => expect(sync).toHaveBeenCalled());
    await view.user.click(button('Sair da tela'));

    release();

    expect(
      await screen.findByText(t('parents.tasks.pendingSyncArchive', { title: 'Lição de casa' })),
    ).toBeTruthy();
  });

  it('says a failed archive that answers after the guardian left the list, naming the task', async () => {
    const { backend } = guardianBackend();
    let release: () => void = () => {};
    const held = new Promise<Awaited<ReturnType<typeof backend.taskRepository.save>>>((resolve) => {
      release = () => resolve(fail(appError('CONFLICT', 'changed')));
    });
    vi.spyOn(backend.taskRepository, 'save').mockImplementationOnce(() => held);
    const view = renderApp(<ListHost />, { backend, path: '/tarefas' });
    await view.user.click(await archiveButton('Lição de casa'));
    await view.user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: t('parents.tasks.archive') }),
    );
    await waitFor(() => expect(screen.getByRole('dialog')).toBeTruthy());
    await view.user.click(button('Sair da tela'));

    release();

    expect(
      await screen.findByText(
        t('parents.tasks.failedFor', { title: 'Lição de casa', reason: t('errors.CONFLICT') }),
      ),
    ).toBeTruthy();
  });

  it('keeps the result of each retry when two retries overlap', async () => {
    const { backend } = guardianBackend();
    const sync = vi
      .spyOn(backend.commands, 'syncTaskOccurrences')
      .mockResolvedValue(fail(appError('REMOTE_ERROR', 'down')));
    const view = renderApp(<TasksScreen />, { backend, path: '/tarefas' });
    await view.user.click(await archiveButton('Lição de casa'));
    await view.user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: t('parents.tasks.archive') }),
    );
    await view.user.click(await archiveButton('Escovar os dentes'));
    await view.user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: t('parents.tasks.archive') }),
    );
    const retries = await screen.findAllByRole('button', { name: t('parents.tasks.retrySync') });
    let release: () => void = () => {};
    const held = new Promise<Awaited<ReturnType<typeof backend.commands.syncTaskOccurrences>>>(
      (resolve) => {
        release = () => resolve(ok({ created: 0, updated: 0, removed: 0 }));
      },
    );
    sync.mockImplementationOnce(() => held);
    sync.mockResolvedValueOnce(ok({ created: 0, updated: 0, removed: 0 }));

    await view.user.click(retries[0] as HTMLElement);
    await view.user.click(retries[1] as HTMLElement);
    await waitFor(() =>
      expect(screen.getAllByRole('button', { name: t('parents.tasks.retrySync') })).toHaveLength(1),
    );
    release();

    await waitFor(() =>
      expect(screen.queryByRole('button', { name: t('parents.tasks.retrySync') })).toBeNull(),
    );
  });

  it('does not show an earlier archive error in the next dialog', async () => {
    const { backend } = guardianBackend();
    vi.spyOn(backend.taskRepository, 'save').mockResolvedValueOnce(
      fail(appError('CONFLICT', 'changed')),
    );
    const view = renderApp(<TasksScreen />, { backend, path: '/tarefas' });
    await view.user.click(await archiveButton('Lição de casa'));
    await view.user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: t('parents.tasks.archive') }),
    );
    await screen.findByText(t('errors.CONFLICT'));
    await view.user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: t('common.actions.cancel') }),
    );

    await view.user.click(await archiveButton('Escovar os dentes'));

    expect(within(screen.getByRole('dialog')).queryByText(t('errors.CONFLICT'))).toBeNull();
  });
});

describe('retries and stored versions', () => {
  async function lostCreate(backend: ReturnType<typeof guardianBackend>['backend']) {
    const stored = backend.taskRepository.save.bind(backend.taskRepository);
    vi.spyOn(backend.taskRepository, 'save').mockImplementationOnce(
      async (task, childIds, expected) => {
        await stored(task, childIds, expected);
        return fail(appError('NETWORK_ERROR', 'The response was lost'));
      },
    );
  }

  async function lostEdit(backend: ReturnType<typeof guardianBackend>['backend']) {
    const stored = backend.taskRepository.save.bind(backend.taskRepository);
    vi.spyOn(backend.taskRepository, 'save').mockImplementationOnce(
      async (task, childIds, expected) => {
        await stored(task, childIds, expected);
        return fail(appError('NETWORK_ERROR', 'The response was lost'));
      },
    );
  }

  function occurrencesOf(backend: ReturnType<typeof guardianBackend>['backend'], taskId: string) {
    return [...backend.occurrences.values()].filter((occurrence) => occurrence.taskId === taskId);
  }

  /** A create whose response was lost: the task is stored, the screen still shows the draft. */
  async function lostCreateDraft() {
    const guardian = guardianBackend();
    const { backend } = guardian;
    await lostCreate(backend);
    const view = renderApp(<NewTaskScreen />, { backend, path: '/tarefas/nova' });
    await view.user.type(await nameField(), 'Guardar o caderno');
    await view.user.click(radio('Mochila'));
    await view.user.click(button('Lia'));
    await view.user.click(await saveButton());
    expect(await screen.findByText(t('parents.tasks.unknownOutcome'))).toBeTruthy();
    const draftId = [...backend.tasks.values()].find(
      (entry) => entry.task.title === 'Guardar o caderno',
    )?.task.id;
    if (!draftId) throw new Error('The first attempt should have been stored');
    return { ...view, backend, draftId, guardian };
  }

  it('says the task was already saved when a save finds it stored, and keeps the draft', async () => {
    const { user, backend, router } = await lostCreateDraft();

    await user.click(await saveButton());

    expect(await screen.findByText(t('parents.tasks.createConflictHint'))).toBeTruthy();
    expect(router.url.pathname).toBe('/tarefas/nova');
    expect(((await nameField()) as HTMLInputElement).value).toBe('Guardar o caderno');
    expect(
      [...backend.tasks.values()].filter((entry) => entry.task.title === 'Guardar o caderno'),
    ).toHaveLength(1);
  });

  it('shows an unknown outcome as unconfirmed, not as a refusal, and keeps the draft', async () => {
    const { backend } = guardianBackend();
    await lostCreate(backend);
    const view = renderApp(<NewTaskScreen />, { backend, path: '/tarefas/nova' });
    await view.user.type(await nameField(), 'Guardar o caderno');
    await view.user.click(radio('Mochila'));
    await view.user.click(button('Lia'));

    await view.user.click(await saveButton());

    expect(await screen.findByText(t('parents.tasks.unknownOutcome'))).toBeTruthy();
    expect(screen.queryByText(t('errors.NETWORK_ERROR'))).toBeNull();
    expect(((await nameField()) as HTMLInputElement).value).toBe('Guardar o caderno');
    expect(view.router.url.pathname).toBe('/tarefas/nova');
  });

  it('opens the saved task and generates its occurrences, which the lost answer never did', async () => {
    const { user, backend, router, draftId } = await lostCreateDraft();
    await user.click(await saveButton());
    await screen.findByText(t('parents.tasks.createConflictHint'));
    expect(occurrencesOf(backend, draftId)).toHaveLength(0);

    await user.click(screen.getByRole('button', { name: t('parents.tasks.openSaved') }));

    await waitFor(() => expect(router.url.pathname).toBe(`/tarefas/${draftId}`));
    expect(occurrencesOf(backend, draftId).length).toBeGreaterThan(0);
  });

  it('keeps the draft and says so when the saved task was archived before it was opened', async () => {
    const { user, backend, draftId, router } = await lostCreateDraft();
    await user.click(await saveButton());
    await screen.findByText(t('parents.tasks.createConflictHint'));
    const entry = backend.tasks.get(draftId);
    if (!entry) throw new Error('The saved task is missing');
    await backend.taskRepository.save(
      { ...entry.task, archived: true },
      entry.childIds,
      backend.taskVersion(draftId),
    );

    await user.click(screen.getByRole('button', { name: t('parents.tasks.openSaved') }));

    expect(await screen.findByText(t('parents.tasks.storedArchived'))).toBeTruthy();
    expect(((await nameField()) as HTMLInputElement).value).toBe('Guardar o caderno');
    expect(router.url.pathname).toBe('/tarefas/nova');
  });

  it('moves to the task with its pending sync when opening it cannot generate the occurrences', async () => {
    const { user, backend, draftId, router } = await lostCreateDraft();
    await user.click(await saveButton());
    await screen.findByText(t('parents.tasks.createConflictHint'));
    vi.spyOn(backend.commands, 'syncTaskOccurrences').mockResolvedValue(
      fail(appError('REMOTE_ERROR', 'down')),
    );

    await user.click(screen.getByRole('button', { name: t('parents.tasks.openSaved') }));

    await waitFor(() => expect(router.url.pathname).toBe(`/tarefas/${draftId}`));
    expect(router.url.search).toContain('pendencias=occurrences');
  });

  it('reloads the stored version after a lost edit and drops the occurrences it no longer produces', async () => {
    const { backend, tasks, children } = guardianBackend();
    const entry = backend.tasks.get(tasks.homework);
    if (!entry) throw new Error('The sample task is missing');
    await backend.taskRepository.save(
      entry.task,
      [children.lia, children.theo],
      backend.taskVersion(tasks.homework),
    );
    await backend.commands.syncTaskOccurrences(tasks.homework);
    await lostEdit(backend);
    const view = renderApp(<EditTaskScreen taskId={tasks.homework} />, {
      backend,
      path: `/tarefas/${tasks.homework}`,
    });
    await nameField();
    await view.user.click(radio('Uma vez'));
    await view.user.type(field(t('parents.tasks.dateLabel')), '31/12/2099');
    await view.user.click(screen.getByRole('button', { name: /^Theo/ }));
    await view.user.click(await saveButton());
    expect(await screen.findByText(t('parents.tasks.unknownOutcome'))).toBeTruthy();

    await view.user.click(await saveButton());
    expect(await screen.findByText(t('parents.tasks.conflictAfterUnknown'))).toBeTruthy();
    await view.user.click(button(t('parents.tasks.reloadCurrent')));

    await waitFor(() =>
      expect(
        occurrencesOf(backend, tasks.homework).filter(
          (occurrence) => occurrence.childId === children.theo || occurrence.day !== '2099-12-31',
        ),
      ).toHaveLength(0),
    );
  });

  it('does not form the group again after a save that left occurrences pending', async () => {
    const { backend, tasks } = guardianBackend();
    const formed = vi.spyOn(backend.choiceGroupRepository, 'create');
    vi.spyOn(backend.commands, 'syncTaskOccurrences').mockResolvedValue(
      fail(appError('REMOTE_ERROR', 'down')),
    );
    const view = renderApp(<EditTaskScreen taskId={tasks.homework} />, {
      backend,
      path: `/tarefas/${tasks.homework}`,
    });
    await nameField();
    await view.user.click(radio(t('parents.tasks.choiceGroupShort')));
    await view.user.type(field(t('parents.tasks.groupTitleLabel')), 'Noite');
    await view.user.click(button('Arrumar o quarto'));
    await view.user.click(button('Escovar os dentes'));
    await view.user.click(await saveButton());
    await waitFor(() => expect(view.queryClient.isMutating()).toBe(0));

    const title = await nameField();
    await view.user.clear(title);
    await view.user.type(title, 'Lição de casa de hoje');
    await view.user.click(await saveButton());

    await waitFor(() => expect(view.queryClient.isMutating()).toBe(0));
    expect(formed).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(t('parents.tasks.conflictHint'))).toBeNull();
    expect(radio(t('parents.tasks.choiceGroupShort')).hasAttribute('disabled')).toBe(true);
  });

  it('goes on with the last known version when the group is formed but the task cannot be read again', async () => {
    const { backend, tasks } = guardianBackend();
    const formGroup = backend.choiceGroupRepository.create.bind(backend.choiceGroupRepository);
    vi.spyOn(backend.choiceGroupRepository, 'create').mockImplementationOnce(async (group) => {
      const formed = await formGroup(group);
      // Only the read that follows the group fails: the save itself has already been stored.
      backend.taskRepository.get = async () => fail(appError('NETWORK_ERROR', 'offline'));
      return formed;
    });
    const view = renderApp(<EditTaskScreen taskId={tasks.homework} />, {
      backend,
      path: `/tarefas/${tasks.homework}`,
    });
    await nameField();
    await view.user.click(radio(t('parents.tasks.choiceGroupShort')));
    await view.user.type(field(t('parents.tasks.groupTitleLabel')), 'Noite');
    await view.user.click(button('Arrumar o quarto'));
    await view.user.click(button('Escovar os dentes'));

    await view.user.click(await saveButton());

    await waitFor(() => expect(view.router.url.pathname).toBe('/tarefas'));
    expect(screen.queryByText(t('errors.NETWORK_ERROR'))).toBeNull();
  });

  it('ignores a held Enter on the wizard so it does not submit a step', async () => {
    const { backend } = guardianBackend();
    renderApp(<NewTaskScreen />, { backend, path: '/tarefas/nova', complexity: 'simple' });
    const continueButton = await screen.findByRole('button', {
      name: t('common.actions.continue'),
    });

    expect(fireEvent.keyDown(continueButton, { key: 'Enter', repeat: true })).toBe(false);
  });

  it('disables the choice control of a task that already belongs to a group', async () => {
    const { backend } = guardianBackend();
    const grouped = [...backend.tasks.values()].find((entry) => entry.task.choiceGroupId);
    if (!grouped) throw new Error('The sample family has no group');
    renderApp(<EditTaskScreen taskId={grouped.task.id} />, {
      backend,
      path: `/tarefas/${grouped.task.id}`,
    });

    expect(
      (await screen.findByRole('radio', { name: /Grupo de escolha/ })).hasAttribute('disabled'),
    ).toBe(true);
  });

  it('shows an archived child assigned to the task, selected, so it can be removed', async () => {
    const { backend, tasks, children } = guardianBackend();
    const theo = backend.children.get(children.theo);
    const entry = backend.tasks.get(tasks.homework);
    if (!theo || !entry) throw new Error('The sample family is missing');
    backend.children.set(theo.id, { ...theo, archived: true });
    backend.tasks.set(tasks.homework, { ...entry, childIds: [children.theo] });
    renderApp(<EditTaskScreen taskId={tasks.homework} />, {
      backend,
      path: `/tarefas/${tasks.homework}`,
    });

    const pill = await screen.findByRole('button', {
      name: t('parents.tasks.archivedChild', { name: theo.nickname }),
    });
    expect(pill.getAttribute('aria-pressed')).toBe('true');
  });

  it('keeps the draft and shows the error when reloading the current version fails', async () => {
    const { backend, tasks } = guardianBackend();
    const entry = backend.tasks.get(tasks.homework);
    if (!entry) throw new Error('The sample task is missing');
    const view = renderApp(<EditTaskScreen taskId={tasks.homework} />, {
      backend,
      path: `/tarefas/${tasks.homework}`,
    });
    const title = await nameField();
    await view.user.clear(title);
    await view.user.type(title, 'Minha versão');
    await backend.taskRepository.save(
      { ...entry.task, title: 'Versão da outra pessoa' },
      entry.childIds,
      backend.taskVersion(tasks.homework),
    );
    await view.user.click(await saveButton());
    backend.taskRepository.get = async () => fail(appError('NETWORK_ERROR', 'offline'));

    await view.user.click(
      await screen.findByRole('button', { name: t('parents.tasks.reloadCurrent') }),
    );

    expect(await screen.findByText(t('errors.NETWORK_ERROR'))).toBeTruthy();
    expect(((await nameField()) as HTMLInputElement).value).toBe('Minha versão');
  });

  it('does not conflict with itself after a save that left occurrences pending', async () => {
    const { backend, tasks } = guardianBackend();
    vi.spyOn(backend.commands, 'syncTaskOccurrences').mockResolvedValueOnce(
      fail(appError('REMOTE_ERROR', 'down')),
    );
    const view = renderApp(<EditPage taskId={tasks.homework} />, {
      backend,
      path: `/tarefas/${tasks.homework}`,
    });
    const title = await nameField();
    await view.user.clear(title);
    await view.user.type(title, 'Primeira');
    await view.user.click(await saveButton());
    expect(await screen.findByText(t('parents.tasks.pendingSync'))).toBeTruthy();
    await waitFor(() => expect(view.router.url.searchParams.get('pendencias')).toBe('occurrences'));

    await view.user.clear(await nameField());
    await view.user.type(await nameField(), 'Segunda');
    await view.user.click(await saveButton());

    await waitFor(() => expect(backend.tasks.get(tasks.homework)?.task.title).toBe('Segunda'));
    expect(screen.queryByText(t('parents.tasks.conflictHint'))).toBeNull();
  });

  it('keeps each notice true through a failed sync, a retry and a failed sync again', async () => {
    const { backend, tasks } = guardianBackend();
    const sync = vi.spyOn(backend.commands, 'syncTaskOccurrences');
    sync.mockResolvedValueOnce(fail(appError('REMOTE_ERROR', 'down')));
    const view = renderApp(<EditPage taskId={tasks.homework} />, {
      backend,
      path: `/tarefas/${tasks.homework}`,
    });
    await view.user.clear(await nameField());
    await view.user.type(await nameField(), 'Primeira');
    await view.user.click(await saveButton());
    expect(await screen.findByText(t('parents.tasks.pendingSync'))).toBeTruthy();

    await view.user.click(button(t('parents.tasks.retrySync')));
    expect(await screen.findByText(t('parents.tasks.occurrencesGenerated'))).toBeTruthy();
    expect(screen.queryByText(t('parents.tasks.pendingSync'))).toBeNull();
    // The retry button leaves the page with its notice: the focus goes to the notice, not the body.
    expect(document.activeElement).not.toBe(document.body);
    expect(
      screen.getByText(t('parents.tasks.occurrencesGenerated')).closest('[tabindex="-1"]'),
    ).toBe(document.activeElement);

    sync.mockResolvedValueOnce(fail(appError('REMOTE_ERROR', 'down')));
    await view.user.clear(await nameField());
    await view.user.type(await nameField(), 'Segunda');
    await view.user.click(await saveButton());
    expect(await screen.findByText(t('parents.tasks.pendingSync'))).toBeTruthy();
    expect(screen.queryByText(t('parents.tasks.occurrencesGenerated'))).toBeNull();
  });

  it('keeps the group notice true after each save that could not form the group', async () => {
    const { backend, tasks } = guardianBackend();
    const formGroup = vi.spyOn(backend.choiceGroupRepository, 'create');
    formGroup.mockResolvedValueOnce(fail(appError('REMOTE_ERROR', 'down')));
    formGroup.mockResolvedValueOnce(fail(appError('REMOTE_ERROR', 'down')));
    const view = renderApp(<EditPage taskId={tasks.homework} />, {
      backend,
      path: `/tarefas/${tasks.homework}`,
    });
    await nameField();
    await view.user.click(radio(t('parents.tasks.choiceGroupShort')));
    await view.user.type(field(t('parents.tasks.groupTitleLabel')), 'Noite');
    await view.user.click(button('Arrumar o quarto'));
    await view.user.click(button('Escovar os dentes'));

    await view.user.click(await saveButton());
    expect(await screen.findByText(t('parents.tasks.pendingGroup'))).toBeTruthy();

    await view.user.click(await saveButton());
    expect(await screen.findByText(t('parents.tasks.pendingGroup'))).toBeTruthy();
    expect(formGroup).toHaveBeenCalledTimes(2);
  });

  it('keeps what was typed when the sync fails after reloading, and again when it is retried', async () => {
    const { backend, tasks } = guardianBackend();
    await lostEdit(backend);
    const view = renderApp(<EditTaskScreen taskId={tasks.homework} />, {
      backend,
      path: `/tarefas/${tasks.homework}`,
    });
    const title = (await nameField()) as HTMLInputElement;
    await view.user.clear(title);
    await view.user.type(title, 'Edit lost');
    await view.user.click(await saveButton());
    await screen.findByText(t('parents.tasks.unknownOutcome'));
    await view.user.click(await saveButton());
    await screen.findByText(t('parents.tasks.conflictAfterUnknown'));
    vi.spyOn(backend.commands, 'syncTaskOccurrences').mockResolvedValueOnce(
      fail(appError('REMOTE_ERROR', 'down')),
    );

    await view.user.click(button(t('parents.tasks.reloadCurrent')));

    expect(await screen.findByText(t('parents.tasks.pendingSync'))).toBeTruthy();
    await waitFor(() => expect(view.router.url.searchParams.get('pendencias')).toBe('occurrences'));
    // The reload remounts the form, so the field is read again from the screen.
    const reloaded = (await nameField()) as HTMLInputElement;
    await view.user.clear(reloaded);
    await view.user.type(reloaded, 'Depois do reload');

    await view.user.click(button(t('parents.tasks.retrySync')));

    expect(await screen.findByText(t('parents.tasks.occurrencesGenerated'))).toBeTruthy();
    expect(reloaded.value).toBe('Depois do reload');
    expect(screen.queryByText(t('parents.tasks.saved'))).toBeNull();
    expect(view.router.url.pathname).toBe(`/tarefas/${tasks.homework}`);
  });
  it('says the saved task cannot be opened now, and keeps the draft', async () => {
    const { user, backend, router } = await lostCreateDraft();
    await user.click(await saveButton());
    await screen.findByText(t('parents.tasks.createConflictHint'));
    vi.spyOn(backend.taskRepository, 'get').mockResolvedValue(
      fail(appError('NETWORK_ERROR', 'offline')),
    );

    await user.click(screen.getByRole('button', { name: t('parents.tasks.openSaved') }));

    expect(await screen.findByText(t('parents.tasks.storedUnavailable'))).toBeTruthy();
    expect(((await nameField()) as HTMLInputElement).value).toBe('Guardar o caderno');
    expect(router.url.pathname).toBe('/tarefas/nova');
  });
  it('opens the created task still pending its group, and says the group was not made', async () => {
    const { backend } = guardianBackend();
    await lostCreate(backend);
    const view = renderApp(<NewTaskScreen />, { backend, path: '/tarefas/nova' });
    await view.user.type(await nameField(), 'Guardar o caderno');
    await view.user.click(radio('Mochila'));
    await view.user.click(button('Lia'));
    await view.user.click(radio(t('parents.tasks.choiceGroupShort')));
    await view.user.type(field(t('parents.tasks.groupTitleLabel')), 'Noite');
    await view.user.click(button('Arrumar o quarto'));
    await view.user.click(button('Escovar os dentes'));
    const formGroup = vi.spyOn(backend.choiceGroupRepository, 'create');
    await view.user.click(await saveButton());
    await screen.findByText(t('parents.tasks.unknownOutcome'));
    await view.user.click(await saveButton());
    await screen.findByText(t('parents.tasks.createConflictHint'));

    await view.user.click(button(t('parents.tasks.openSaved')));

    const draftId = [...backend.tasks.values()].find(
      (entry) => entry.task.title === 'Guardar o caderno',
    )?.task.id;
    await waitFor(() => expect(view.router.url.pathname).toBe(`/tarefas/${draftId}`));
    expect(view.router.url.searchParams.get('pendencias')).toBe('group');
    expect(formGroup).not.toHaveBeenCalled();
  });

  it('says the group was not made after a lost edit reloads, so the choices do not silently vanish', async () => {
    const { backend, tasks } = guardianBackend();
    await lostEdit(backend);
    const view = renderApp(<EditPage taskId={tasks.homework} />, {
      backend,
      path: `/tarefas/${tasks.homework}`,
    });
    await nameField();
    await view.user.click(radio(t('parents.tasks.choiceGroupShort')));
    await view.user.type(field(t('parents.tasks.groupTitleLabel')), 'Noite');
    await view.user.click(button('Arrumar o quarto'));
    await view.user.click(button('Escovar os dentes'));
    await view.user.click(await saveButton());
    await screen.findByText(t('parents.tasks.unknownOutcome'));
    await view.user.click(await saveButton());
    await screen.findByText(t('parents.tasks.conflictAfterUnknown'));

    await view.user.click(button(t('parents.tasks.reloadCurrent')));

    expect(await screen.findByText(t('parents.tasks.pendingGroup'))).toBeTruthy();
  });

  it('does not say the group was not created when its answer was lost but the group is stored', async () => {
    const { backend } = guardianBackend();
    const stored = backend.choiceGroupRepository.create.bind(backend.choiceGroupRepository);
    vi.spyOn(backend.choiceGroupRepository, 'create').mockImplementationOnce(async (...args) => {
      await stored(...args);
      return fail(appError('NETWORK_ERROR', 'The response was lost'));
    });
    const view = renderApp(<NewTaskScreen />, { backend, path: '/tarefas/nova' });
    await view.user.type(await nameField(), 'Ler antes de dormir');
    await view.user.click(radio('Livro'));
    await view.user.click(button('Lia'));
    await view.user.click(radio(t('parents.tasks.choiceGroupShort')));
    await view.user.type(field(t('parents.tasks.groupTitleLabel')), 'Noite');
    await view.user.click(button('Arrumar o quarto'));
    await view.user.click(button('Escovar os dentes'));

    await view.user.click(await saveButton());

    await waitFor(() => expect(view.router.url.pathname).toBe('/tarefas'));
    expect(view.router.url.search).toBe('');
    expect(
      [...backend.choiceGroups.values()].filter((group) => group.title === 'Noite'),
    ).toHaveLength(1);
  });

  it('says the group could not be confirmed when its answer was lost and the task cannot be read again', async () => {
    const { backend } = guardianBackend();
    const stored = backend.choiceGroupRepository.create.bind(backend.choiceGroupRepository);
    vi.spyOn(backend.choiceGroupRepository, 'create').mockImplementationOnce(async (...args) => {
      await stored(...args);
      return fail(appError('NETWORK_ERROR', 'The response was lost'));
    });
    vi.spyOn(backend.taskRepository, 'get').mockResolvedValue(
      fail(appError('NETWORK_ERROR', 'offline')),
    );
    const view = renderApp(<NewTaskScreen />, { backend, path: '/tarefas/nova' });
    await view.user.type(await nameField(), 'Ler antes de dormir');
    await view.user.click(radio('Livro'));
    await view.user.click(button('Lia'));
    await view.user.click(radio(t('parents.tasks.choiceGroupShort')));
    await view.user.type(field(t('parents.tasks.groupTitleLabel')), 'Noite');
    await view.user.click(button('Arrumar o quarto'));
    await view.user.click(button('Escovar os dentes'));

    await view.user.click(await saveButton());

    await waitFor(() =>
      expect(view.router.url.searchParams.get('pendencias')).toBe('groupUnconfirmed'),
    );
  });

  it('refuses to save an edit once the task was archived meanwhile, and says so after the reload', async () => {
    const { backend, tasks } = guardianBackend();
    const entry = backend.tasks.get(tasks.homework);
    if (!entry) throw new Error('The sample task is missing');
    const view = renderApp(<EditPage taskId={tasks.homework} />, {
      backend,
      path: `/tarefas/${tasks.homework}`,
    });
    await view.user.clear(await nameField());
    await view.user.type(await nameField(), 'Minha versão');
    await backend.taskRepository.save(
      { ...entry.task, archived: true },
      entry.childIds,
      backend.taskVersion(tasks.homework),
    );
    await view.user.click(await saveButton());
    await screen.findByText(t('parents.tasks.conflictHint'));

    await view.user.click(button(t('parents.tasks.reloadCurrent')));

    expect(await screen.findByText(t('parents.tasks.archivedWhileEditing'))).toBeTruthy();
    await view.user.click(await saveButton());
    expect(screen.queryByText(t('parents.tasks.saved'))).toBeNull();
    expect(view.router.url.pathname).toBe(`/tarefas/${tasks.homework}`);
  });

  it('says a reload is offline at once, and does not replace what is typed when the network returns', async () => {
    const { backend, tasks } = guardianBackend();
    const entry = backend.tasks.get(tasks.homework);
    if (!entry) throw new Error('The sample task is missing');
    const view = renderApp(<EditPage taskId={tasks.homework} />, {
      backend,
      path: `/tarefas/${tasks.homework}`,
    });
    await view.user.clear(await nameField());
    await view.user.type(await nameField(), 'Minha versão');
    await backend.taskRepository.save(
      { ...entry.task, title: 'Outra versão' },
      entry.childIds,
      backend.taskVersion(tasks.homework),
    );
    await view.user.click(await saveButton());
    await screen.findByText(t('parents.tasks.conflictHint'));

    onlineManager.setOnline(false);
    try {
      await view.user.click(button(t('parents.tasks.reloadCurrent')));
      expect(await screen.findByText(t('errors.NETWORK_ERROR'))).toBeTruthy();
    } finally {
      onlineManager.setOnline(true);
    }
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));

    expect(((await nameField()) as HTMLInputElement).value).toBe('Minha versão');
  });

  it('moves the focus to the group notice when the group ends pending after an edit, if the focus is free', async () => {
    const { backend, tasks } = guardianBackend();
    vi.spyOn(backend.choiceGroupRepository, 'create').mockResolvedValueOnce(
      fail(appError('NETWORK_ERROR', 'The response was lost')),
    );
    const view = renderApp(<EditPage taskId={tasks.homework} />, {
      backend,
      path: `/tarefas/${tasks.homework}`,
    });
    await nameField();
    await view.user.click(radio(t('parents.tasks.choiceGroupShort')));
    await view.user.type(field(t('parents.tasks.groupTitleLabel')), 'Noite');
    await view.user.click(button('Arrumar o quarto'));
    await view.user.click(button('Escovar os dentes'));
    await view.user.click(await saveButton());

    const notice = await screen.findByText(t('parents.tasks.pendingGroup'));
    expect(document.activeElement).toBe(notice.closest('[tabindex="-1"]'));
  });

  it('says the task could not be confirmed, without saying it was saved, when a save with a new group got no answer', async () => {
    const { backend, tasks } = guardianBackend();
    await lostEdit(backend);
    const view = renderApp(<EditPage taskId={tasks.homework} />, {
      backend,
      path: `/tarefas/${tasks.homework}`,
    });
    await nameField();
    await view.user.click(radio(t('parents.tasks.choiceGroupShort')));
    await view.user.type(field(t('parents.tasks.groupTitleLabel')), 'Noite');
    await view.user.click(button('Arrumar o quarto'));
    await view.user.click(await saveButton());

    expect(await screen.findByText(t('parents.tasks.groupUnknown'))).toBeTruthy();
    expect(screen.queryByText(t('parents.tasks.pendingGroup'))).toBeNull();
  });

  it('shows at once that an archived task cannot be saved, and refuses a save of it', async () => {
    const { backend, tasks } = guardianBackend();
    const entry = backend.tasks.get(tasks.homework);
    if (!entry) throw new Error('The sample task is missing');
    await backend.taskRepository.save(
      { ...entry.task, archived: true },
      entry.childIds,
      backend.taskVersion(tasks.homework),
    );
    const view = renderApp(<EditPage taskId={tasks.homework} />, {
      backend,
      path: `/tarefas/${tasks.homework}`,
    });
    expect(await screen.findByText(t('parents.tasks.archivedOnOpen'))).toBeTruthy();
    expect(screen.queryByText(t('parents.tasks.archivedWhileEditing'))).toBeNull();
    const save = vi.spyOn(backend.taskRepository, 'save');

    await view.user.click(await saveButton());

    expect(save).not.toHaveBeenCalled();
    expect(screen.getByText(t('parents.tasks.archivedOnOpen'))).toBeTruthy();
  });

  it('gives the focus to the pending sync of a second save that leaves the sync pending', async () => {
    const { backend, tasks } = guardianBackend();
    vi.spyOn(backend.commands, 'syncTaskOccurrences').mockResolvedValue(
      fail(appError('REMOTE_ERROR', 'down')),
    );
    const view = renderApp(<EditPage taskId={tasks.homework} />, {
      backend,
      path: `/tarefas/${tasks.homework}`,
    });
    await view.user.clear(await nameField());
    await view.user.type(await nameField(), 'Primeira');
    await view.user.click(await saveButton());
    await screen.findByText(t('parents.tasks.pendingSync'));
    await view.user.clear(await nameField());
    await view.user.type(await nameField(), 'Segunda');

    await view.user.click(await saveButton());

    await screen.findAllByText(t('parents.tasks.pendingSync'));
    const notice = screen.getByText(t('parents.tasks.pendingSync')).closest('[tabindex="-1"]');
    expect(document.activeElement).toBe(notice);
  });

  it('keeps the focus in the field the guardian is typing in when a sync answer arrives', async () => {
    const { backend, tasks } = guardianBackend();
    const sync = vi.spyOn(backend.commands, 'syncTaskOccurrences');
    sync.mockResolvedValueOnce(fail(appError('REMOTE_ERROR', 'down')));
    const view = renderApp(<EditPage taskId={tasks.homework} />, {
      backend,
      path: `/tarefas/${tasks.homework}`,
    });
    await view.user.clear(await nameField());
    await view.user.type(await nameField(), 'Primeira');
    await view.user.click(await saveButton());
    await screen.findByText(t('parents.tasks.pendingSync'));
    let release: () => void = () => {};
    sync.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          release = () => resolve(fail(appError('REMOTE_ERROR', 'down')));
        }),
    );
    await view.user.click(button(t('parents.tasks.retrySync')));
    await view.user.click(await nameField());
    await view.user.type(await nameField(), 'x');

    release();

    expect(await screen.findByText(t('errors.REMOTE_ERROR'))).toBeTruthy();
    expect(document.activeElement).toBe(await nameField());
  });

  it('does not send an edit whose read answers after the session ended', async () => {
    const { backend, tasks } = guardianBackend();
    const stored = backend.taskRepository.get.bind(backend.taskRepository);
    const view = renderApp(<EditPage taskId={tasks.homework} />, {
      backend,
      path: `/tarefas/${tasks.homework}`,
    });
    await view.user.clear(await nameField());
    await view.user.type(await nameField(), 'Depois de sair');
    const save = vi.spyOn(backend.taskRepository, 'save');
    let release: () => void = () => {};
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    vi.spyOn(backend.taskRepository, 'get').mockImplementationOnce(async (id) => {
      await held;
      return stored(id);
    });
    await view.user.click(await saveButton());

    act(() => view.queryClient.setQueryData(queryKeys.session, { status: 'SIGNED_OUT' }));
    release();
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));

    expect(save).not.toHaveBeenCalled();
  });

  it('sends and says nothing after a sign-out whose next session check never answers', async () => {
    const { backend, tasks } = guardianBackend();
    const stored = backend.taskRepository.get.bind(backend.taskRepository);
    const view = renderApp(<EditPageWithSignOut taskId={tasks.homework} />, {
      backend,
      path: `/tarefas/${tasks.homework}`,
    });
    await view.user.clear(await nameField());
    await view.user.type(await nameField(), 'Segredo da família');
    const save = vi.spyOn(backend.taskRepository, 'save');
    let release: () => void = () => {};
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    vi.spyOn(backend.taskRepository, 'get').mockImplementationOnce(async (id) => {
      await held;
      return stored(id);
    });
    await view.user.click(await saveButton());

    vi.spyOn(backend.auth, 'currentUser').mockImplementation(() => new Promise(() => {}));
    await view.user.click(button('Sair da conta'));
    await waitFor(() => expect(view.router.url.pathname).toBe('/entrar'));
    release();
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));

    expect(save).not.toHaveBeenCalled();
    expect(document.body.textContent).not.toContain('Segredo da família');
  });

  it('says nothing of a save that answers after the session ended', async () => {
    const { backend, tasks } = guardianBackend();
    let release: () => void = () => {};
    const held = new Promise<Awaited<ReturnType<typeof backend.taskRepository.save>>>((resolve) => {
      release = () => resolve(ok(undefined as never));
    });
    vi.spyOn(backend.taskRepository, 'save').mockImplementationOnce(() => held);
    const view = renderApp(<EditPage taskId={tasks.homework} />, {
      backend,
      path: `/tarefas/${tasks.homework}`,
    });
    await view.user.clear(await nameField());
    await view.user.type(await nameField(), 'Enviada');
    await view.user.click(await saveButton());
    await waitFor(() => expect(backend.taskRepository.save).toHaveBeenCalled());

    act(() => view.queryClient.setQueryData(queryKeys.session, { status: 'SIGNED_OUT' }));
    release();

    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
    expect(screen.queryByText(t('parents.tasks.saved'))).toBeNull();
  });

  it('does not send an archive whose read answers after the session ended', async () => {
    const { backend } = guardianBackend();
    const stored = backend.taskRepository.get.bind(backend.taskRepository);
    let release: () => void = () => {};
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    const read = vi.spyOn(backend.taskRepository, 'get').mockImplementationOnce(async (id) => {
      await held;
      return stored(id);
    });
    const save = vi.spyOn(backend.taskRepository, 'save');
    const view = renderApp(<TasksScreen />, { backend, path: '/tarefas' });
    await view.user.click(await archiveButton('Lição de casa'));
    await view.user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: t('parents.tasks.archive') }),
    );
    await waitFor(() => expect(read).toHaveBeenCalled());

    act(() => view.queryClient.setQueryData(queryKeys.session, { status: 'SIGNED_OUT' }));
    release();
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));

    expect(save).not.toHaveBeenCalled();
  });

  it('saves an edit whose read answers after the guardian left the form', async () => {
    const { backend, tasks } = guardianBackend();
    const stored = backend.taskRepository.get.bind(backend.taskRepository);
    const view = renderApp(<EditHost taskId={tasks.homework} />, {
      backend,
      path: `/tarefas/${tasks.homework}`,
    });
    await view.user.clear(await nameField());
    await view.user.type(await nameField(), 'Saindo');
    const save = vi.spyOn(backend.taskRepository, 'save');
    let release: () => void = () => {};
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    vi.spyOn(backend.taskRepository, 'get').mockImplementationOnce(async (id) => {
      await held;
      return stored(id);
    });
    await view.user.click(await saveButton());

    await view.user.click(button('Sair da tela'));
    release();

    expect(await screen.findByText(t('parents.tasks.saved'))).toBeTruthy();
    expect(save).toHaveBeenCalledOnce();
  });

  it('says a save that fails after the guardian left the form in a toast, naming the task', async () => {
    const { backend, tasks } = guardianBackend();
    let release: () => void = () => {};
    const held = new Promise<Awaited<ReturnType<typeof backend.taskRepository.save>>>((resolve) => {
      release = () => resolve(fail(appError('CONFLICT', 'changed')));
    });
    const save = vi.spyOn(backend.taskRepository, 'save').mockImplementationOnce(() => held);
    const view = renderApp(<EditHost taskId={tasks.homework} />, {
      backend,
      path: `/tarefas/${tasks.homework}`,
    });
    await view.user.clear(await nameField());
    await view.user.type(await nameField(), 'Saindo');
    await view.user.click(await saveButton());
    await waitFor(() => expect(save).toHaveBeenCalled());

    await view.user.click(button('Sair da tela'));
    release();

    expect(
      await screen.findByText(
        t('parents.tasks.saveFailedAfterLeaving', {
          title: 'Saindo',
          reason: t('errors.CONFLICT'),
        }),
      ),
    ).toBeTruthy();
  });

  it('moves the focus to the heading after a reload, because the notice that held it is gone', async () => {
    const { backend, tasks } = guardianBackend();
    await lostEdit(backend);
    const view = renderApp(<EditPage taskId={tasks.homework} />, {
      backend,
      path: `/tarefas/${tasks.homework}`,
    });
    await view.user.clear(await nameField());
    await view.user.type(await nameField(), 'Edit lost');
    await view.user.click(await saveButton());
    await screen.findByText(t('parents.tasks.unknownOutcome'));
    await view.user.click(await saveButton());
    await screen.findByText(t('parents.tasks.conflictAfterUnknown'));

    await view.user.click(button(t('parents.tasks.reloadCurrent')));

    await waitFor(() => expect(document.activeElement?.tagName).toBe('H1'));
  });

  it('does not move the guardian when the saved task answers after they left the screen', async () => {
    const { user, backend, router, unmount } = await lostCreateDraft();
    await user.click(await saveButton());
    await screen.findByText(t('parents.tasks.createConflictHint'));
    let release: () => void = () => {};
    const held = new Promise<Awaited<ReturnType<typeof backend.commands.syncTaskOccurrences>>>(
      (resolve) => {
        release = () => resolve(ok({ created: 0, updated: 0, removed: 0 }));
      },
    );
    vi.spyOn(backend.commands, 'syncTaskOccurrences').mockImplementation(() => held);

    await user.click(screen.getByRole('button', { name: t('parents.tasks.openSaved') }));
    await waitFor(() => expect(backend.commands.syncTaskOccurrences).toHaveBeenCalled());
    unmount();
    release();

    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(router.url.pathname).toBe('/tarefas/nova');
  });

  it('does not sync the saved task when the session ended while it was being read', async () => {
    const { user, backend, queryClient } = await lostCreateDraft();
    await user.click(await saveButton());
    await screen.findByText(t('parents.tasks.createConflictHint'));
    const stored = backend.taskRepository.get.bind(backend.taskRepository);
    let release: () => void = () => {};
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    const sync = vi.spyOn(backend.commands, 'syncTaskOccurrences');
    vi.spyOn(backend.taskRepository, 'get').mockImplementationOnce(async (id) => {
      await held;
      return stored(id);
    });

    await user.click(screen.getByRole('button', { name: t('parents.tasks.openSaved') }));
    act(() => queryClient.setQueryData(queryKeys.session, { status: 'SIGNED_OUT' }));
    release();

    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
    expect(sync).not.toHaveBeenCalled();
  });

  it('does not sync the saved task when the guardian left while it was being read', async () => {
    const { user, backend, unmount } = await lostCreateDraft();
    await user.click(await saveButton());
    await screen.findByText(t('parents.tasks.createConflictHint'));
    const stored = backend.taskRepository.get.bind(backend.taskRepository);
    let release: () => void = () => {};
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    const sync = vi.spyOn(backend.commands, 'syncTaskOccurrences');
    vi.spyOn(backend.taskRepository, 'get').mockImplementationOnce(async (id) => {
      await held;
      return stored(id);
    });

    await user.click(screen.getByRole('button', { name: t('parents.tasks.openSaved') }));
    unmount();
    release();

    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(sync).not.toHaveBeenCalled();
  });

  it('shows that the saved task is opening while it is read and synced', async () => {
    const { user, backend, draftId, router } = await lostCreateDraft();
    await user.click(await saveButton());
    await screen.findByText(t('parents.tasks.createConflictHint'));
    let release: () => void = () => {};
    const held = new Promise<Awaited<ReturnType<typeof backend.taskRepository.get>>>((resolve) => {
      release = () => resolve(fail(appError('NETWORK_ERROR', 'slow')));
    });
    vi.spyOn(backend.taskRepository, 'get').mockImplementation(() => held);

    await user.click(screen.getByRole('button', { name: t('parents.tasks.openSaved') }));

    expect(await screen.findByText(t('parents.tasks.openingSaved'))).toBeTruthy();
    release();
    await screen.findByText(t('parents.tasks.storedUnavailable'));
    expect(router.url.pathname).toBe('/tarefas/nova');
    expect(draftId).toBeTruthy();
  });
});

describe('new task', () => {
  it('saves a task with every field, and it generates its occurrences', async () => {
    const { backend, children } = guardianBackend();
    const view = renderApp(<NewTaskScreen />, { backend, path: '/tarefas/nova' });
    await view.user.type(await nameField(), 'Guardar o caderno');
    await view.user.click(radio('Mochila'));
    await view.user.click(button('Lia'));
    await view.user.click(radio(t('parents.tasks.exactTime')));
    fireEvent.change(field(t('parents.tasks.time')), { target: { value: '17:45' } });
    await view.user.type(field(t('parents.tasks.suggestedTimeMin')), '20');
    await view.user.click(radio(t('parents.tasks.supportMilestones')));
    await view.user.click(radio(t('parents.tasks.guardian')));
    await view.user.click(increasePoints());
    await view.user.click(radio(t('parents.tasks.freeOrder')));
    await view.user.click(button(t('parents.tasks.addStep')));
    await view.user.type(field(t('parents.tasks.stepLabel', { number: 1 })), 'Fechar o zíper');
    await expectNoAxeViolations(view.container);

    await view.user.click(await saveButton());

    await waitFor(() => expect(view.router.url.pathname).toBe('/tarefas'));
    const created = [...backend.tasks.values()].find(
      (entry) => entry.task.title === 'Guardar o caderno',
    );
    expect(created?.childIds).toEqual([children.lia]);
    expect(created?.task).toMatchObject({
      scheduledTime: '17:45',
      period: 'AFTERNOON',
      timerMinutes: 20,
      supportLevel: 'MILESTONES',
      confirmationLevel: 'GUARDIAN',
      freeOrder: true,
      points: 10,
    });
    expect(created?.task.steps?.map((step) => step.text)).toEqual(['Fechar o zíper']);
    const generated = [...backend.occurrences.values()].filter(
      (occurrence) => occurrence.taskId === created?.task.id,
    );
    expect(generated.length).toBeGreaterThan(0);
  });

  it('refuses an empty form beside each field and moves the focus to the first one', async () => {
    const view = renderApp(<NewTaskScreen />, { path: '/tarefas/nova' });
    await view.user.click(await saveButton());
    expect(await screen.findByText(t('parents.tasks.titleRequired'))).toBeTruthy();
    expect(screen.getByText(t('parents.tasks.childrenRequired'))).toBeTruthy();
    expect(document.activeElement).toBe(await nameField());
    await expectNoAxeViolations(view.container);
  });

  it('asks one section at a time in simple mode', async () => {
    const view = renderApp(<NewTaskScreen />, { path: '/tarefas/nova', complexity: 'simple' });
    expect(
      await screen.findByText(t('parents.tasks.wizardStep', { current: 1, total: 4 })),
    ).toBeTruthy();
    await view.user.click(button(t('common.actions.continue')));
    expect(await screen.findByText(t('parents.tasks.titleRequired'))).toBeTruthy();
    expect(screen.queryByText(t('parents.tasks.wizardStep', { current: 2, total: 4 }))).toBeNull();
  });

  it('does not save when the step-3 button is double clicked, before step 4 is shown', async () => {
    const { backend } = guardianBackend();
    const tasksBefore = backend.tasks.size;
    const view = renderApp(<NewTaskScreen />, {
      backend,
      path: '/tarefas/nova',
      complexity: 'simple',
    });
    await view.user.type(await nameField(), 'Guardar o caderno');
    await view.user.click(radio('Mochila'));
    await view.user.click(button(t('common.actions.continue')));
    await view.user.click(button('Lia'));
    await view.user.click(button(t('common.actions.continue')));

    await view.user.dblClick(button(t('common.actions.continue')));

    expect(
      await screen.findByText(t('parents.tasks.wizardStep', { current: 4, total: 4 })),
    ).toBeTruthy();
    expect(backend.tasks.size).toBe(tasksBefore);
  });

  it('keeps the task and sends the user to finish the pending sync', async () => {
    const { backend, children } = guardianBackend();
    vi.spyOn(backend.commands, 'syncTaskOccurrences').mockResolvedValueOnce(
      fail(appError('REMOTE_ERROR', 'down')),
    );
    const view = renderApp(<NewTaskScreen />, { backend, path: '/tarefas/nova' });
    await view.user.type(await nameField(), 'Ler um conto');
    await view.user.click(radio('Livro'));
    await view.user.click(button('Theo'));
    await view.user.click(await saveButton());

    await waitFor(() => expect(view.router.url.pathname).toMatch(/^\/tarefas\/[^/]+$/));
    expect(view.router.url.searchParams.get('pendencias')).toBe('occurrences');
    const created = [...backend.tasks.values()].find(
      (entry) => entry.task.title === 'Ler um conto',
    );
    expect(created?.childIds).toEqual([children.theo]);
    expect(created?.task.icon).toBe('book-open');
  });

  it('retries only the sync from the task page and keeps what is on screen', async () => {
    const { backend, tasks } = guardianBackend();
    const save = vi.spyOn(backend.taskRepository, 'save');
    const sync = vi.spyOn(backend.commands, 'syncTaskOccurrences');
    const view = renderApp(<EditTaskScreen taskId={tasks.homework} pendencies="occurrences" />, {
      backend,
      path: `/tarefas/${tasks.homework}?pendencias=occurrences`,
    });
    expect(await screen.findByText(t('parents.tasks.pendingSync'))).toBeTruthy();
    const title = (await nameField()) as HTMLInputElement;
    await view.user.clear(title);
    await view.user.type(title, 'Mudança ainda não salva');

    await view.user.click(button(t('parents.tasks.retrySync')));

    expect(await screen.findByText(t('parents.tasks.occurrencesGenerated'))).toBeTruthy();
    expect(screen.queryByText(t('parents.tasks.pendingSync'))).toBeNull();
    expect(screen.queryByText(t('parents.tasks.saved'))).toBeNull();
    expect(title.value).toBe('Mudança ainda não salva');
    expect(view.router.url.pathname).toBe(`/tarefas/${tasks.homework}`);
    expect(sync).toHaveBeenCalledWith(tasks.homework);
    expect(save).not.toHaveBeenCalled();
  });

  it('keeps a group off free order when the arrow keys pass through it on the way', async () => {
    const { backend } = guardianBackend();
    const view = renderApp(<NewTaskScreen />, { backend, path: '/tarefas/nova' });
    await view.user.type(await nameField(), 'Ler antes de dormir');
    await view.user.click(radio('Livro'));
    await view.user.click(button('Lia'));
    await view.user.click(radio(t('parents.tasks.none')));
    radio(t('parents.tasks.none')).focus();
    await view.user.keyboard('{ArrowRight}{ArrowRight}');
    expect(radio(t('parents.tasks.choiceGroupShort')).getAttribute('aria-checked')).toBe('true');
    await view.user.type(field(t('parents.tasks.groupTitleLabel')), 'Noite');
    await view.user.click(button('Arrumar o quarto'));
    await view.user.click(button('Lição de casa'));
    await view.user.click(await saveButton());

    await waitFor(() => expect(view.router.url.pathname).toBe('/tarefas'));
    const saved = [...backend.tasks.values()].find(
      (entry) => entry.task.title === 'Ler antes de dormir',
    );
    expect(saved?.task.freeOrder).toBe(false);
    expect(saved?.task.choiceGroupId).toBeDefined();
  });

  it('moves the focus to the next step, or to add step, when a step is removed', async () => {
    const { backend } = guardianBackend();
    const view = renderApp(<NewTaskScreen />, { backend, path: '/tarefas/nova' });
    await nameField();
    await view.user.click(button(t('parents.tasks.addStep')));
    await view.user.click(button(t('parents.tasks.addStep')));
    await view.user.type(field(t('parents.tasks.stepLabel', { number: 1 })), 'Primeiro');
    await view.user.type(field(t('parents.tasks.stepLabel', { number: 2 })), 'Segundo');

    await view.user.click(button(t('parents.tasks.removeStep', { number: 1 })));
    expect(document.activeElement).toBe(field(t('parents.tasks.stepLabel', { number: 1 })));

    await view.user.click(button(t('parents.tasks.removeStep', { number: 1 })));
    expect(document.activeElement).toBe(button(t('parents.tasks.addStep')));
  });

  it('forms a choice group of three with the new task and two others', async () => {
    const { backend, tasks } = guardianBackend();
    const view = renderApp(<NewTaskScreen />, { backend, path: '/tarefas/nova' });
    await view.user.type(await nameField(), 'Ler antes de dormir');
    await view.user.click(radio('Livro'));
    await view.user.click(button('Lia'));
    await view.user.click(radio(t('parents.tasks.choiceGroupShort')));
    await view.user.type(field(t('parents.tasks.groupTitleLabel')), 'Noite');
    await view.user.click(button('Arrumar o quarto'));
    await view.user.click(button('Lição de casa'));
    await view.user.click(await saveButton());

    await waitFor(() => expect(view.router.url.pathname).toBe('/tarefas'));
    const group = [...backend.choiceGroups.values()].find((entry) => entry.title === 'Noite');
    expect(group?.taskIds).toHaveLength(3);
    expect(group?.taskIds).toEqual(expect.arrayContaining([tasks.tidyRoom, tasks.homework]));
  });
});

describe('edit task', () => {
  it('reports a conflict and keeps what was typed', async () => {
    const { backend, tasks } = guardianBackend();
    const entry = backend.tasks.get(tasks.homework);
    if (!entry) throw new Error('The sample task is missing');
    const view = renderApp(<EditTaskScreen taskId={tasks.homework} />, {
      backend,
      path: `/tarefas/${tasks.homework}`,
    });
    const title = await nameField();
    await view.user.clear(title);
    await view.user.type(title, 'Lição de casa de hoje');

    await backend.taskRepository.save(
      entry.task,
      entry.childIds,
      backend.taskVersion(tasks.homework),
    );
    await view.user.click(await saveButton());

    expect(await screen.findByText(t('parents.tasks.conflictHint'))).toBeTruthy();
    expect(((await nameField()) as HTMLInputElement).value).toBe('Lição de casa de hoje');
  });

  it('shows the failure with a retry when the cached task cannot be refreshed', async () => {
    const { backend, tasks } = guardianBackend();
    const firstVisit = renderApp(<EditTaskScreen taskId={tasks.homework} />, {
      backend,
      path: `/tarefas/${tasks.homework}`,
    });
    await nameField();
    const cache = firstVisit.queryClient;
    firstVisit.unmount();
    backend.taskRepository.get = async () => fail(appError('NETWORK_ERROR', 'offline'));

    renderApp(<EditTaskScreen taskId={tasks.homework} />, {
      backend,
      path: `/tarefas/${tasks.homework}`,
      queryClient: cache,
    });

    expect(await screen.findByText(t('errors.NETWORK_ERROR'))).toBeTruthy();
    expect(screen.getByRole('button', { name: t('common.actions.tryAgain') })).toBeTruthy();
  });

  it('starts the form from the version fetched on this visit, not from a stale cache', async () => {
    const { backend, tasks } = guardianBackend();
    const entry = backend.tasks.get(tasks.homework);
    if (!entry) throw new Error('The sample task is missing');
    const firstVisit = renderApp(<EditTaskScreen taskId={tasks.homework} />, {
      backend,
      path: `/tarefas/${tasks.homework}`,
    });
    await nameField();
    const cache = firstVisit.queryClient;
    firstVisit.unmount();
    await backend.taskRepository.save(
      { ...entry.task, title: 'Versão da outra pessoa' },
      entry.childIds,
      backend.taskVersion(tasks.homework),
    );

    const secondVisit = renderApp(<EditTaskScreen taskId={tasks.homework} />, {
      backend,
      path: `/tarefas/${tasks.homework}`,
      queryClient: cache,
    });
    await waitFor(async () =>
      expect(((await nameField()) as HTMLInputElement).value).toBe('Versão da outra pessoa'),
    );
    await secondVisit.user.click(await saveButton());

    await waitFor(() =>
      expect(backend.tasks.get(tasks.homework)?.task.title).toBe('Versão da outra pessoa'),
    );
    expect(screen.queryByText(t('parents.tasks.conflictHint'))).toBeNull();
  });

  it('moves the focus to the conflict notice and scrolls it into view', async () => {
    const { backend, tasks } = guardianBackend();
    const entry = backend.tasks.get(tasks.homework);
    if (!entry) throw new Error('The sample task is missing');
    const scrollIntoView = vi.spyOn(Element.prototype, 'scrollIntoView');
    try {
      const view = renderApp(<EditTaskScreen taskId={tasks.homework} />, {
        backend,
        path: `/tarefas/${tasks.homework}`,
      });
      const title = await nameField();
      await view.user.clear(title);
      await view.user.type(title, 'Minha versão');
      await backend.taskRepository.save(
        { ...entry.task, title: 'Versão da outra pessoa' },
        entry.childIds,
        backend.taskVersion(tasks.homework),
      );

      await view.user.click(await saveButton());
      await screen.findByText(t('parents.tasks.conflictHint'));

      const notice = scrollIntoView.mock.contexts[0] as HTMLElement | undefined;
      expect(notice?.textContent).toContain(t('parents.tasks.conflictHint'));
      expect(document.activeElement).toBe(notice);
    } finally {
      scrollIntoView.mockRestore();
    }
  });

  it('keeps refusing a second save of a stale draft instead of overwriting the other edit', async () => {
    const { backend, tasks } = guardianBackend();
    const entry = backend.tasks.get(tasks.homework);
    if (!entry) throw new Error('The sample task is missing');
    const view = renderApp(<EditTaskScreen taskId={tasks.homework} />, {
      backend,
      path: `/tarefas/${tasks.homework}`,
    });
    const title = await nameField();
    await view.user.clear(title);
    await view.user.type(title, 'Minha versão');
    await backend.taskRepository.save(
      { ...entry.task, title: 'Versão da outra pessoa' },
      entry.childIds,
      backend.taskVersion(tasks.homework),
    );

    await view.user.click(await saveButton());
    expect(await screen.findByText(t('parents.tasks.conflictHint'))).toBeTruthy();
    await view.user.click(await saveButton());

    await screen.findByText(t('parents.tasks.conflictHint'));
    expect(backend.tasks.get(tasks.homework)?.task.title).toBe('Versão da outra pessoa');
  });

  it('keeps the draft pinned to the version it loaded when a refetch sees the other edit', async () => {
    const { backend, tasks } = guardianBackend();
    const entry = backend.tasks.get(tasks.homework);
    if (!entry) throw new Error('The sample task is missing');
    const view = renderApp(<EditTaskScreen taskId={tasks.homework} />, {
      backend,
      path: `/tarefas/${tasks.homework}`,
    });
    const title = await nameField();
    await view.user.clear(title);
    await view.user.type(title, 'Minha versão');
    await backend.taskRepository.save(
      { ...entry.task, title: 'Versão da outra pessoa' },
      entry.childIds,
      backend.taskVersion(tasks.homework),
    );
    await view.queryClient.refetchQueries();

    await view.user.click(await saveButton());

    expect(await screen.findByText(t('parents.tasks.conflictHint'))).toBeTruthy();
    expect(((await nameField()) as HTMLInputElement).value).toBe('Minha versão');
    expect(backend.tasks.get(tasks.homework)?.task.title).toBe('Versão da outra pessoa');
  });

  it('keeps the typed values when a background refetch fails', async () => {
    const { backend, tasks } = guardianBackend();
    const view = renderApp(<EditTaskScreen taskId={tasks.homework} />, {
      backend,
      path: `/tarefas/${tasks.homework}`,
    });
    const title = await nameField();
    await view.user.clear(title);
    await view.user.type(title, 'Ainda digitando');

    backend.taskRepository.get = async () => fail(appError('NETWORK_ERROR', 'offline'));
    await view.queryClient.refetchQueries();

    await waitFor(() => expect(view.queryClient.isFetching()).toBe(0));
    expect(((await nameField()) as HTMLInputElement).value).toBe('Ainda digitando');
  });

  it('reloads the current values on demand and discards the draft', async () => {
    const { backend, tasks } = guardianBackend();
    const entry = backend.tasks.get(tasks.homework);
    if (!entry) throw new Error('The sample task is missing');
    const view = renderApp(<EditTaskScreen taskId={tasks.homework} />, {
      backend,
      path: `/tarefas/${tasks.homework}`,
    });
    const title = await nameField();
    await view.user.clear(title);
    await view.user.type(title, 'Minha versão');
    await backend.taskRepository.save(
      { ...entry.task, title: 'Versão da outra pessoa' },
      entry.childIds,
      backend.taskVersion(tasks.homework),
    );
    await view.user.click(await saveButton());
    await view.user.click(
      await screen.findByRole('button', { name: t('parents.tasks.reloadCurrent') }),
    );

    await waitFor(async () =>
      expect(((await nameField()) as HTMLInputElement).value).toBe('Versão da outra pessoa'),
    );
  });

  it('does not change the occurrences that were already started', async () => {
    const { backend, tasks, children } = guardianBackend();
    const started = [...backend.occurrences.values()].find(
      (occurrence) => occurrence.taskId === tasks.homework && occurrence.childId === children.lia,
    );
    if (!started) throw new Error('The sample occurrence is missing');
    backend.occurrences.set(started.id, {
      ...started,
      status: 'IN_PROGRESS',
      currentStep: 1,
      titleSnapshot: 'Lição de casa',
    });
    const view = renderApp(<EditTaskScreen taskId={tasks.homework} />, {
      backend,
      path: `/tarefas/${tasks.homework}`,
    });
    const title = await nameField();
    await view.user.clear(title);
    await view.user.type(title, 'Lição com novo nome');
    await view.user.click(await saveButton());

    await waitFor(() => expect(view.router.url.pathname).toBe('/tarefas'));
    expect(backend.tasks.get(tasks.homework)?.task.title).toBe('Lição com novo nome');
    expect(backend.occurrences.get(started.id)?.titleSnapshot).toBe('Lição de casa');
  });
});
