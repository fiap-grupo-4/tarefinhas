import type { Points } from '@app/domain';
import { createUseCases, createSampleFamily } from '../testing';
import { fail } from '@app/domain';
import { describe, expect, it, vi } from 'vitest';
import { appError } from '../shared';

const clock = { now: () => new Date('2030-01-05T09:00:00') };

function setup() {
  const sample = createSampleFamily({ clock });
  return { ...sample, useCases: createUseCases(sample.backend), day: sample.backend.today() };
}

const versionOf = (backend: ReturnType<typeof setup>['backend'], taskId: string) =>
  backend.taskVersion(taskId);

const taskInput = (overrides = {}) => ({
  categoryId: '00000000-0000-4000-8000-000000000099',
  title: 'Regar as plantas',
  icon: 'leaf',
  recurrence: { type: 'DAILY' as const },
  period: 'MORNING' as const,
  confirmationLevel: 'TRUST' as const,
  points: 5 as Points,
  freeOrder: false,
  ...overrides,
});

async function startAndSubmit(useCases: ReturnType<typeof createUseCases>, occurrenceId: string) {
  await useCases.tasks.startOccurrence.execute({ occurrenceId });
  return useCases.tasks.submitOccurrence.execute({ occurrenceId });
}

describe('CreateTask, UpdateTask and ArchiveTask', () => {
  it('requires at least one child and plans occurrences on save', async () => {
    const { useCases, familyId, children, backend } = setup();
    const noChildren = await useCases.tasks.createTask.execute({
      familyId,
      task: taskInput(),
      childIds: [],
    });
    expect(noChildren.success ? undefined : noChildren.error.code).toBe('INVALID_TASK');

    const created = await useCases.tasks.createTask.execute({
      familyId,
      task: taskInput(),
      childIds: [children.lia],
    });
    expect(created.success).toBe(true);
    const occurrences = [...backend.occurrences.values()].filter(
      (occurrence) => created.success && occurrence.taskId === created.data.task.id,
    );
    expect(occurrences.length).toBeGreaterThan(0);
  });

  it('does not report a retried create as saved when the stored task differs', async () => {
    const { useCases, familyId, children, backend } = setup();
    const draftId = '0a000000-0000-4000-8000-0000000000e1';
    const first = await useCases.tasks.createTask.execute({
      familyId,
      task: taskInput({ id: draftId, title: 'Ler' }),
      childIds: [children.lia],
    });
    expect(first.success).toBe(true);

    const retry = await useCases.tasks.createTask.execute({
      familyId,
      task: taskInput({ id: draftId, title: 'Ler um conto' }),
      childIds: [children.lia],
    });

    expect(retry).toMatchObject({ success: false, error: { code: 'CONFLICT' } });
    expect(backend.tasks.get(draftId)?.task.title).toBe('Ler');
  });

  it('does not save a task whose command was cancelled before it was sent', async () => {
    const { useCases, familyId, children, backend } = setup();
    const before = backend.tasks.size;

    const result = await useCases.tasks.createTask.execute({
      familyId,
      task: taskInput({ title: 'Ler' }),
      childIds: [children.lia],
      signal: { aborted: true },
    });

    expect(result).toMatchObject({ success: false, error: { code: 'CANCELLED' } });
    expect(backend.tasks.size).toBe(before);
  });

  it('updates future pending occurrences but keeps started ones', async () => {
    const { useCases, tasks, children, backend } = setup();
    const taskId = tasks.brushTeeth;
    const started = backend.seedOccurrence({
      taskId,
      childId: children.lia,
      status: 'IN_PROGRESS',
    });
    const updated = await useCases.tasks.updateTask.execute({
      taskId,
      expectedUpdatedAt: versionOf(backend, taskId),
      changes: { title: 'Escovar bem os dentes', points: 8 as Points },
    });
    expect(updated.success).toBe(true);
    const pending = [...backend.occurrences.values()].find(
      (occurrence) => occurrence.taskId === taskId && occurrence.status === 'PENDING',
    );
    expect(pending?.titleSnapshot).toBe('Escovar bem os dentes');
    expect(backend.occurrences.get(started.id)?.titleSnapshot).toBe('Escovar os dentes');
  });

  it('removes future pending occurrences when archiving', async () => {
    const { useCases, tasks, children, backend } = setup();
    const started = backend.seedOccurrence({
      taskId: tasks.brushTeeth,
      childId: children.lia,
      status: 'IN_PROGRESS',
    });
    await useCases.tasks.archiveTask.execute({ taskId: tasks.brushTeeth });
    const remaining = [...backend.occurrences.values()].filter(
      (occurrence) => occurrence.taskId === tasks.brushTeeth,
    );
    expect(remaining.map((occurrence) => occurrence.id)).toEqual([started.id]);
    const missing = await useCases.tasks.archiveTask.execute({ taskId: 'missing' });
    expect(missing.success ? undefined : missing.error.code).toBe('NOT_FOUND');
  });
});

describe('Guided session', () => {
  it('starts an occurrence and rejects a second start', async () => {
    const { useCases, tasks, children, backend } = setup();
    const occurrence = [...backend.occurrences.values()].find(
      (entry) => entry.taskId === tasks.brushTeeth && entry.childId === children.lia,
    );
    const id = occurrence?.id ?? '';
    const started = await useCases.tasks.startOccurrence.execute({ occurrenceId: id });
    expect(started.success && started.data.status).toBe('IN_PROGRESS');
    const again = await useCases.tasks.startOccurrence.execute({ occurrenceId: id });
    expect(again.success).toBe(false);
    const missing = await useCases.tasks.startOccurrence.execute({ occurrenceId: 'missing' });
    expect(missing.success ? undefined : missing.error.code).toBe('NOT_FOUND');
  });

  it('enforces step order and blocks submission before the last step', async () => {
    const { useCases, tasks, children, backend } = setup();
    backend.activeChildId = children.lia;
    const occurrence = [...backend.occurrences.values()].find(
      (entry) => entry.taskId === tasks.homework && entry.childId === children.lia,
    );
    const id = occurrence?.id ?? '';
    const outOfOrder = await useCases.tasks.completeStep.execute({ occurrenceId: id, position: 2 });
    expect(outOfOrder.success).toBe(false);
    await useCases.tasks.startOccurrence.execute({ occurrenceId: id });
    const stillOutOfOrder = await useCases.tasks.completeStep.execute({
      occurrenceId: id,
      position: 2,
    });
    expect(stillOutOfOrder.success).toBe(false);
    expect(
      (await useCases.tasks.completeStep.execute({ occurrenceId: id, position: 1 })).success,
    ).toBe(true);
    const early = await useCases.tasks.submitOccurrence.execute({ occurrenceId: id });
    expect(early.success ? undefined : early.error.code).toBe('STEPS_INCOMPLETE');
    await useCases.tasks.completeStep.execute({ occurrenceId: id, position: 2 });
    await useCases.tasks.completeStep.execute({ occurrenceId: id, position: 3 });
    const submitted = await useCases.tasks.submitOccurrence.execute({ occurrenceId: id });
    expect(submitted.success && submitted.data.status).toBe('SUBMITTED');
  });

  it('requires a photo for evidence-level tasks and credits trust-level tasks right away', async () => {
    const { useCases, tasks, children, backend } = setup();
    backend.activeChildId = children.lia;
    const evidence = [...backend.occurrences.values()].find(
      (entry) => entry.taskId === tasks.tidyRoom && entry.childId === children.lia,
    );
    const evidenceId = evidence?.id ?? '';
    await useCases.tasks.startOccurrence.execute({ occurrenceId: evidenceId });
    const withoutPhoto = await useCases.tasks.submitOccurrence.execute({
      occurrenceId: evidenceId,
    });
    expect(withoutPhoto.success ? undefined : withoutPhoto.error.code).toBe('EVIDENCE_REQUIRED');
    const withPhoto = await useCases.tasks.submitOccurrence.execute({
      occurrenceId: evidenceId,
      evidence: { extension: 'jpg', contentType: 'image/jpeg', data: new Uint8Array([1, 2, 3]) },
    });
    expect(withPhoto.success && withPhoto.data.status).toBe('SUBMITTED');
    expect(backend.uploads.size).toBe(1);

    const trust = [...backend.occurrences.values()].find(
      (entry) => entry.taskId === tasks.brushTeeth && entry.childId === children.lia,
    );
    const result = await startAndSubmit(useCases, trust?.id ?? '');
    expect(result.success && result.data.status).toBe('APPROVED');
    expect(result.success && result.data.pointsCredited).toBe(5);
    expect(result.success && result.data.balance).toBe(5);
  });
});

describe('ChooseOption', () => {
  it('hides the other option and locks the choice once started', async () => {
    const { useCases, children, tasks, choiceGroupId, backend, day } = setup();
    backend.activeChildId = children.lia;
    const chosen = await useCases.tasks.chooseOption.execute({
      choiceGroupId,
      day,
      taskId: tasks.drawing,
    });
    expect(chosen.success && chosen.data.chosenTaskId).toBe(tasks.drawing);

    const myDay = await useCases.dashboard.getMyDay.execute({ childId: children.lia });
    const night = myDay.success ? myDay.data.periods.NIGHT : [];
    expect(night.some((item) => item.taskId === tasks.drawing)).toBe(true);
    expect(night.some((item) => item.taskId === tasks.readBook)).toBe(false);

    const drawingOccurrence = [...backend.occurrences.values()].find(
      (entry) => entry.taskId === tasks.drawing && entry.childId === children.lia,
    );
    await useCases.tasks.startOccurrence.execute({ occurrenceId: drawingOccurrence?.id ?? '' });
    const locked = await useCases.tasks.chooseOption.execute({
      choiceGroupId,
      day,
      taskId: tasks.readBook,
    });
    expect(locked.success ? undefined : locked.error.code).toBe('CHOICE_LOCKED');
  });

  it('rejects tasks outside the group', async () => {
    const { useCases, children, tasks, choiceGroupId, backend, day } = setup();
    backend.activeChildId = children.lia;
    const result = await useCases.tasks.chooseOption.execute({
      choiceGroupId,
      day,
      taskId: tasks.brushTeeth,
    });
    expect(result.success ? undefined : result.error.code).toBe('INVALID_CHOICE');
  });
});

describe('ReorderTasks', () => {
  it('reorders free-order occurrences of the same period', async () => {
    const { useCases, familyId, children, backend, day } = setup();
    backend.activeChildId = children.lia;
    const first = await useCases.tasks.createTask.execute({
      familyId,
      task: taskInput({ title: 'Primeira', freeOrder: true }),
      childIds: [children.lia],
    });
    const second = await useCases.tasks.createTask.execute({
      familyId,
      task: taskInput({ title: 'Segunda', freeOrder: true }),
      childIds: [children.lia],
    });
    const ids = [first, second].map((result) => (result.success ? result.data.task.id : ''));
    const occurrenceIds = [...backend.occurrences.values()]
      .filter((occurrence) => ids.includes(occurrence.taskId) && occurrence.day === day)
      .map((occurrence) => occurrence.id);
    expect(occurrenceIds.length).toBe(2);

    const reordered = await useCases.tasks.reorderTasks.execute({
      day,
      period: 'MORNING',
      orderedIds: [occurrenceIds[1] as string, occurrenceIds[0] as string],
    });
    expect(reordered.success && reordered.data).toEqual([
      { id: occurrenceIds[1], position: 1 },
      { id: occurrenceIds[0], position: 2 },
    ]);

    const invalid = await useCases.tasks.reorderTasks.execute({
      day,
      period: 'MORNING',
      orderedIds: [occurrenceIds[0] as string, occurrenceIds[0] as string],
    });
    expect(invalid.success ? undefined : invalid.error.code).toBe('INVALID_ORDER');
    const empty = await useCases.tasks.reorderTasks.execute({
      day,
      period: 'MORNING',
      orderedIds: [],
    });
    expect(empty.success ? undefined : empty.error.code).toBe('INVALID_ORDER');
  });
});

describe('ListTasks and GetTask', () => {
  it('lists tasks with assignments and gets a single one', async () => {
    const { useCases, tasks } = setup();
    const list = await useCases.tasks.listTasks.execute({});
    expect(list.success && list.data.length).toBe(5);
    const single = await useCases.tasks.getTask.execute({ taskId: tasks.homework });
    expect(single.success && single.data.task.title).toBe('Lição de casa');
    const missing = await useCases.tasks.getTask.execute({ taskId: 'missing' });
    expect(missing.success ? undefined : missing.error.code).toBe('NOT_FOUND');
  });
});

describe('Occurrence sync failing after a save', () => {
  const offline = async () => fail(appError('NETWORK_ERROR', 'offline'));

  it('reports the task as saved, with the occurrences pending', async () => {
    const { useCases, familyId, children, backend } = setup();
    const sync = vi.spyOn(backend.commands, 'syncTaskOccurrences').mockImplementation(offline);
    const before = backend.tasks.size;
    const created = await useCases.tasks.createTask.execute({
      familyId,
      task: taskInput(),
      childIds: [children.lia],
    });
    expect(created).toMatchObject({ success: true, data: { occurrencesPending: true } });
    expect(backend.tasks.size).toBe(before + 1);
    const taskId = created.success ? created.data.task.id : '';

    for (const result of [
      await useCases.tasks.updateTask.execute({
        taskId,
        expectedUpdatedAt: versionOf(backend, taskId),
        changes: { title: 'Outra' },
      }),
      await useCases.tasks.archiveTask.execute({ taskId }),
    ]) {
      expect(result).toMatchObject({ success: true, data: { occurrencesPending: true } });
    }

    sync.mockRestore();
  });

  it('can retry only the sync', async () => {
    const { useCases, familyId, children, backend } = setup();
    vi.spyOn(backend.commands, 'syncTaskOccurrences').mockImplementationOnce(offline);
    const created = await useCases.tasks.createTask.execute({
      familyId,
      task: taskInput(),
      childIds: [children.lia],
    });
    const taskId = created.success ? created.data.task.id : '';
    const before = backend.tasks.size;

    const retried = await useCases.tasks.syncTaskOccurrences.execute({ taskId });

    expect(retried.success && retried.data.created).toBeGreaterThan(0);
    expect(backend.tasks.size).toBe(before);
  });
});

describe('Concurrent edits of a task', () => {
  it('rejects a save based on an outdated version', async () => {
    const { useCases, tasks, backend } = setup();
    const taskId = tasks.brushTeeth;
    const seen = versionOf(backend, taskId);
    const edit = (title: string, expectedUpdatedAt: string) =>
      useCases.tasks.updateTask.execute({ taskId, expectedUpdatedAt, changes: { title } });

    const first = await edit('Primeira edição', seen);
    expect(first.success).toBe(true);
    expect(await edit('Segunda edição', seen)).toMatchObject({
      success: false,
      error: { code: 'CONFLICT' },
    });
    expect(backend.tasks.get(taskId)?.task.title).toBe('Primeira edição');

    const next = first.success ? first.data.updatedAt : '';
    expect((await edit('Terceira edição', next)).success).toBe(true);
  });

  it('does not let a stale edit drop a choice group (RN-23)', async () => {
    const { useCases, familyId, children, backend } = setup();
    const create = async (title: string) => {
      const created = await useCases.tasks.createTask.execute({
        familyId,
        task: taskInput({ title }),
        childIds: [children.lia],
      });
      return created.success ? created.data : undefined;
    };
    const first = await create('Ler');
    const second = await create('Desenhar');
    const taskIds = [first?.task.id ?? '', second?.task.id ?? ''];
    await useCases.tasks.createChoiceGroup.execute({ familyId, title: 'Escolha', taskIds });

    const stale = await useCases.tasks.updateTask.execute({
      taskId: taskIds[0] as string,
      expectedUpdatedAt: first?.updatedAt ?? '',
      changes: { title: 'Ler um livro' },
    });

    expect(stale).toMatchObject({ success: false, error: { code: 'CONFLICT' } });
    expect(backend.tasks.get(taskIds[0] as string)?.task.choiceGroupId).toBeDefined();
  });
});
