// @vitest-environment jsdom
import { appError } from '@app/application';
import { fail } from '@app/domain';
import { t } from '@app/i18n';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { expectNoAxeViolations, guardianBackend, renderApp } from '@/testing/render';
import { EditTaskScreen, NewTaskScreen, TasksScreen } from '.';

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

    expect(await screen.findByText(t('errors.REMOTE_ERROR'))).toBeTruthy();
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

  it('saves the edited title when the guardian retries after a lost response', async () => {
    const { backend } = guardianBackend();
    await lostCreate(backend);
    const view = renderApp(<NewTaskScreen />, { backend, path: '/tarefas/nova' });
    await view.user.type(await nameField(), 'Guardar o caderno');
    await view.user.click(radio('Mochila'));
    await view.user.click(button('Lia'));
    await view.user.click(await saveButton());
    await screen.findByText(t('errors.NETWORK_ERROR'));

    const title = await nameField();
    await view.user.clear(title);
    await view.user.type(title, 'Guardar o caderno azul');
    await view.user.click(await saveButton());

    await waitFor(() => expect(view.router.url.pathname).toBe('/tarefas'));
    const stored = [...backend.tasks.values()].find((entry) =>
      entry.task.title.startsWith('Guardar'),
    );
    expect(stored?.task.title).toBe('Guardar o caderno azul');
  });

  it('does not overwrite a task the other guardian changed after the lost response', async () => {
    const { backend } = guardianBackend();
    await lostCreate(backend);
    const view = renderApp(<NewTaskScreen />, { backend, path: '/tarefas/nova' });
    await view.user.type(await nameField(), 'Guardar o caderno');
    await view.user.click(radio('Mochila'));
    await view.user.click(button('Lia'));
    await view.user.click(await saveButton());
    await screen.findByText(t('errors.NETWORK_ERROR'));
    const entry = [...backend.tasks.values()].find(
      (item) => item.task.title === 'Guardar o caderno',
    );
    if (!entry) throw new Error('The first attempt should have been stored');
    await backend.taskRepository.save(
      { ...entry.task, title: 'Mudança da outra pessoa' },
      entry.childIds,
      backend.taskVersion(entry.task.id),
    );

    await view.user.click(await saveButton());

    expect(await screen.findByText(t('parents.tasks.createConflictHint'))).toBeTruthy();
    expect(backend.tasks.get(entry.task.id)?.task.title).toBe('Mudança da outra pessoa');
    expect(view.router.url.pathname).toBe('/tarefas/nova');
  });

  it('does not treat an archived copy of the retried task as saved', async () => {
    const { backend } = guardianBackend();
    await lostCreate(backend);
    const view = renderApp(<NewTaskScreen />, { backend, path: '/tarefas/nova' });
    await view.user.type(await nameField(), 'Guardar o caderno');
    await view.user.click(radio('Mochila'));
    await view.user.click(button('Lia'));
    await view.user.click(await saveButton());
    await screen.findByText(t('errors.NETWORK_ERROR'));
    const entry = [...backend.tasks.values()].find(
      (item) => item.task.title === 'Guardar o caderno',
    );
    if (!entry) throw new Error('The first attempt should have been stored');
    await backend.taskRepository.save(
      { ...entry.task, archived: true },
      entry.childIds,
      backend.taskVersion(entry.task.id),
    );

    await view.user.click(await saveButton());

    expect(await screen.findByText(t('parents.tasks.createConflictHint'))).toBeTruthy();
    expect(view.router.url.pathname).toBe('/tarefas/nova');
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
    const view = renderApp(<EditTaskScreen taskId={tasks.homework} />, {
      backend,
      path: `/tarefas/${tasks.homework}`,
    });
    const title = await nameField();
    await view.user.clear(title);
    await view.user.type(title, 'Primeira');
    await view.user.click(await saveButton());
    await waitFor(() => expect(view.router.url.searchParams.get('pendencias')).toBe('occurrences'));

    await view.user.clear(await nameField());
    await view.user.type(await nameField(), 'Segunda');
    await view.user.click(await saveButton());

    await waitFor(() => expect(backend.tasks.get(tasks.homework)?.task.title).toBe('Segunda'));
    expect(screen.queryByText(t('parents.tasks.conflictHint'))).toBeNull();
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

  it('stores one task when the guardian retries a save whose response was lost', async () => {
    const { backend } = guardianBackend();
    const tasksBefore = backend.tasks.size;
    const stored = backend.taskRepository.save.bind(backend.taskRepository);
    vi.spyOn(backend.taskRepository, 'save').mockImplementationOnce(
      async (task, childIds, expected) => {
        await stored(task, childIds, expected);
        return fail(appError('NETWORK_ERROR', 'The response was lost'));
      },
    );
    const view = renderApp(<NewTaskScreen />, { backend, path: '/tarefas/nova' });
    await view.user.type(await nameField(), 'Guardar o caderno');
    await view.user.click(radio('Mochila'));
    await view.user.click(button('Lia'));

    await view.user.click(await saveButton());
    await screen.findByText(t('errors.NETWORK_ERROR'));
    await view.user.click(await saveButton());

    await waitFor(() => expect(view.router.url.pathname).toBe('/tarefas'));
    expect(backend.tasks.size).toBe(tasksBefore + 1);
  });

  it('resumes a retry whose stored draft is a later attempt, not the first one', async () => {
    const { backend } = guardianBackend();
    const tasksBefore = backend.tasks.size;
    const stored = backend.taskRepository.save.bind(backend.taskRepository);
    vi.spyOn(backend.taskRepository, 'save')
      .mockImplementationOnce(async () => fail(appError('NETWORK_ERROR', 'offline')))
      .mockImplementationOnce(async (task, childIds, expected) => {
        await stored(task, childIds, expected);
        return fail(appError('NETWORK_ERROR', 'The response was lost'));
      });
    const view = renderApp(<NewTaskScreen />, { backend, path: '/tarefas/nova' });
    await view.user.type(await nameField(), 'Guardar o caderno');
    await view.user.click(radio('Mochila'));
    await view.user.click(button('Lia'));

    await view.user.click(await saveButton());
    await screen.findByText(t('errors.NETWORK_ERROR'));
    await view.user.type(await nameField(), ' de hoje');
    await view.user.click(await saveButton());
    await waitFor(() => expect(view.queryClient.isMutating()).toBe(0));
    await view.user.click(await saveButton());

    await waitFor(() => expect(view.router.url.pathname).toBe('/tarefas'));
    expect(backend.tasks.size).toBe(tasksBefore + 1);
  });

  it('reports a failed read during a retry as a network error, not as a conflict', async () => {
    const { backend } = guardianBackend();
    const stored = backend.taskRepository.save.bind(backend.taskRepository);
    vi.spyOn(backend.taskRepository, 'save').mockImplementationOnce(
      async (task, childIds, expected) => {
        await stored(task, childIds, expected);
        return fail(appError('NETWORK_ERROR', 'The response was lost'));
      },
    );
    const view = renderApp(<NewTaskScreen />, { backend, path: '/tarefas/nova' });
    await view.user.type(await nameField(), 'Guardar o caderno');
    await view.user.click(radio('Mochila'));
    await view.user.click(button('Lia'));
    await view.user.click(await saveButton());
    await screen.findByText(t('errors.NETWORK_ERROR'));
    backend.taskRepository.get = async () => fail(appError('NETWORK_ERROR', 'offline'));

    await view.user.click(await saveButton());

    await waitFor(() => expect(view.queryClient.isMutating()).toBe(0));
    expect(screen.queryByText(t('parents.tasks.createConflictHint'))).toBeNull();
    expect(screen.getByText(t('errors.NETWORK_ERROR'))).toBeTruthy();
  });

  it('saves an edit whose response was lost instead of reporting a conflict with itself', async () => {
    const { backend, tasks } = guardianBackend();
    const stored = backend.taskRepository.save.bind(backend.taskRepository);
    vi.spyOn(backend.taskRepository, 'save').mockImplementationOnce(
      async (task, childIds, expected) => {
        await stored(task, childIds, expected);
        return fail(appError('NETWORK_ERROR', 'The response was lost'));
      },
    );
    const view = renderApp(<EditTaskScreen taskId={tasks.homework} />, {
      backend,
      path: `/tarefas/${tasks.homework}`,
    });
    const title = await nameField();
    await view.user.clear(title);
    await view.user.type(title, 'Lição de casa de hoje');
    await view.user.click(await saveButton());
    await screen.findByText(t('errors.NETWORK_ERROR'));

    await view.user.click(await saveButton());

    await waitFor(() => expect(view.router.url.pathname).toBe('/tarefas'));
    expect(screen.queryByText(t('parents.tasks.conflictHint'))).toBeNull();
  });

  it('does not resume a retry when the other guardian moved the task to other children', async () => {
    const { backend, children } = guardianBackend();
    const before = new Set(backend.tasks.keys());
    const stored = backend.taskRepository.save.bind(backend.taskRepository);
    vi.spyOn(backend.taskRepository, 'save').mockImplementationOnce(
      async (task, childIds, expected) => {
        await stored(task, childIds, expected);
        return fail(appError('NETWORK_ERROR', 'The response was lost'));
      },
    );
    const view = renderApp(<NewTaskScreen />, { backend, path: '/tarefas/nova' });
    await view.user.type(await nameField(), 'Guardar o caderno');
    await view.user.click(radio('Mochila'));
    await view.user.click(button('Lia'));
    await view.user.click(await saveButton());
    await screen.findByText(t('errors.NETWORK_ERROR'));
    const draftId = [...backend.tasks.keys()].find((id) => !before.has(id));
    const entry = draftId ? backend.tasks.get(draftId) : undefined;
    if (!draftId || !entry) throw new Error('The draft was not stored');
    await backend.taskRepository.save(entry.task, [children.theo], backend.taskVersion(draftId));

    await view.user.click(await saveButton());

    await screen.findByText(t('parents.tasks.createConflictHint'));
    expect(view.router.url.pathname).toBe('/tarefas/nova');
  });

  it('offers to open the created task when a retry cannot be resumed', async () => {
    const { backend } = guardianBackend();
    const before = new Set(backend.tasks.keys());
    const stored = backend.taskRepository.save.bind(backend.taskRepository);
    vi.spyOn(backend.taskRepository, 'save').mockImplementationOnce(
      async (task, childIds, expected) => {
        await stored(task, childIds, expected);
        return fail(appError('NETWORK_ERROR', 'The response was lost'));
      },
    );
    const view = renderApp(<NewTaskScreen />, { backend, path: '/tarefas/nova' });
    await view.user.type(await nameField(), 'Guardar o caderno');
    await view.user.click(radio('Mochila'));
    await view.user.click(button('Lia'));
    await view.user.click(await saveButton());
    await screen.findByText(t('errors.NETWORK_ERROR'));
    const draftId = [...backend.tasks.keys()].find((id) => !before.has(id));
    const entry = draftId ? backend.tasks.get(draftId) : undefined;
    if (!draftId || !entry) throw new Error('The draft was not stored');
    await backend.taskRepository.save(
      { ...entry.task, archived: true },
      entry.childIds,
      backend.taskVersion(draftId),
    );
    await view.user.type(await nameField(), ' de hoje');

    await view.user.click(await saveButton());
    await screen.findByText(t('parents.tasks.createConflictHint'));
    await view.user.click(screen.getByRole('button', { name: t('parents.tasks.openCreated') }));

    await waitFor(() => expect(view.router.url.pathname).toBe(`/tarefas/${draftId}`));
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

  it('retries only the sync from the task page while occurrences are pending', async () => {
    const { backend, tasks } = guardianBackend();
    const save = vi.spyOn(backend.taskRepository, 'save');
    const sync = vi.spyOn(backend.commands, 'syncTaskOccurrences');
    const view = renderApp(<EditTaskScreen taskId={tasks.homework} pendencies="occurrences" />, {
      backend,
      path: `/tarefas/${tasks.homework}?pendencias=occurrences`,
    });
    expect(await screen.findByText(t('parents.tasks.pendingSync'))).toBeTruthy();
    expect(screen.queryByText(/falhou/i)).toBeNull();

    await view.user.click(button(t('parents.tasks.retrySync')));
    await waitFor(() => expect(view.router.url.pathname).toBe('/tarefas'));
    expect(sync).toHaveBeenCalledWith(tasks.homework);
    expect(save).not.toHaveBeenCalled();
  });

  it('saves again without a conflict after a group was formed and the sync failed', async () => {
    const { backend } = guardianBackend();
    vi.spyOn(backend.commands, 'syncTaskOccurrences').mockResolvedValue(
      fail(appError('REMOTE_ERROR', 'down')),
    );
    const view = renderApp(<NewTaskScreen />, { backend, path: '/tarefas/nova' });
    await view.user.type(await nameField(), 'Ler antes de dormir');
    await view.user.click(radio('Livro'));
    await view.user.click(button('Lia'));
    await view.user.click(radio(t('parents.tasks.choiceGroupShort')));
    await view.user.type(field(t('parents.tasks.groupTitleLabel')), 'Noite');
    await view.user.click(button('Arrumar o quarto'));
    await view.user.click(button('Lição de casa'));
    await view.user.click(await saveButton());
    await waitFor(() => expect(view.queryClient.isMutating()).toBe(0));

    const title = await nameField();
    await view.user.clear(title);
    await view.user.type(title, 'Ler antes de dormir de novo');
    await view.user.click(await saveButton());

    await waitFor(() =>
      expect(
        [...backend.tasks.values()].some(
          (entry) => entry.task.title === 'Ler antes de dormir de novo',
        ),
      ).toBe(true),
    );
    expect(screen.queryByText(t('parents.tasks.conflictHint'))).toBeNull();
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
