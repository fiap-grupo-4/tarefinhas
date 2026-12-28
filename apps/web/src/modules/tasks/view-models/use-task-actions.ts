'use client';

import type { UseCases } from '@app/application/testing';
import type { Task } from '@app/domain';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AppFailure, queryKeys, unwrap, useSession, useUseCases } from '@/shared';
import { taskFormFromTask, toGroupRequest, toTaskInput, type TaskFormValues } from '../task-form';

/** What a save left undone. The task itself is always saved when these are listed. */
export type TaskPending = 'group' | 'occurrences';

export type SaveTaskInput =
  /** `firstAttempt` is the draft as the first create sent it, before any retry. */
  | { mode: 'create'; draftId: string; form: TaskFormValues; firstAttempt: TaskFormValues }
  | {
      mode: 'edit';
      taskId: string;
      expectedUpdatedAt: string;
      form: TaskFormValues;
      groupLocked: boolean;
    };

export interface SaveTaskOutcome {
  taskId: string;
  task: Task;
  /** The version the stored task has now: the next save of this draft must send it. */
  updatedAt: string;
  pending: TaskPending[];
}

type CreateInput = Extract<SaveTaskInput, { mode: 'create' }>;

/** The stored task is what the first attempt wrote: nobody has changed or archived it since. */
function isFirstAttemptStored(
  stored: { task: Task; childIds: string[] },
  firstAttempt: TaskFormValues,
): boolean {
  if (stored.task.archived) return false;
  const written = toTaskInput(firstAttempt);
  const current = toTaskInput(taskFormFromTask(stored.task, stored.childIds));
  return (
    JSON.stringify(written.input) === JSON.stringify(current.input) &&
    [...written.childIds].sort().join() === [...current.childIds].sort().join()
  );
}

/**
 * A retry of a create whose response was lost finds the id stored. When the stored task is still
 * the first attempt, the retry saves as an edit of it, with the version it has now. Anything else
 * is a real conflict and reaches the guardian with the draft kept.
 */
async function createOrResume(useCases: UseCases, familyId: string, input: CreateInput) {
  const { input: changes, childIds } = toTaskInput(input.form);
  const request = { familyId, task: { ...changes, id: input.draftId }, childIds };
  const created = await useCases.tasks.createTask.execute(request);
  if (created.success) return created.data;
  if (created.error.code !== 'CONFLICT') throw new AppFailure(created.error);
  const stored = await useCases.tasks.getTask.execute({ taskId: input.draftId });
  if (!stored.success || !stored.data || !isFirstAttemptStored(stored.data, input.firstAttempt)) {
    throw new AppFailure(created.error);
  }
  return unwrap(
    useCases.tasks.updateTask.execute({
      taskId: input.draftId,
      expectedUpdatedAt: stored.data.updatedAt,
      changes,
      childIds,
    }),
  );
}

/**
 * Saves the task first, then forms its choice group. A failed group does not undo the task, so it
 * is reported as pending instead of thrown: the screen can finish the job without saving twice.
 */
async function saveTask(
  useCases: UseCases,
  familyId: string,
  input: SaveTaskInput,
): Promise<SaveTaskOutcome> {
  const saved =
    input.mode === 'create'
      ? await createOrResume(useCases, familyId, input)
      : await editTask(useCases, input);
  const pending: TaskPending[] = [];
  const group = toGroupRequest(input.form, {
    groupLocked: input.mode === 'edit' && input.groupLocked,
  });
  if (group) {
    const formed = await useCases.tasks.createChoiceGroup.execute({
      familyId,
      title: group.title,
      taskIds: [saved.task.id, ...group.taskIds],
    });
    if (!formed.success) pending.push('group');
  }
  if (saved.occurrencesPending) pending.push('occurrences');
  return { taskId: saved.task.id, task: saved.task, updatedAt: saved.updatedAt, pending };
}

async function editTask(useCases: UseCases, input: Extract<SaveTaskInput, { mode: 'edit' }>) {
  const { input: changes, childIds } = toTaskInput(input.form);
  return unwrap(
    useCases.tasks.updateTask.execute({
      taskId: input.taskId,
      expectedUpdatedAt: input.expectedUpdatedAt,
      changes,
      childIds,
    }),
  );
}

export function useTaskActions() {
  const useCases = useUseCases();
  const queryClient = useQueryClient();
  const session = useSession().data;
  const familyId = session?.status === 'GUARDIAN' ? session.familyId : '';

  // Occurrences of the home screens change with any task write.
  const refresh = () =>
    Promise.all(
      [queryKeys.tasks, queryKeys.day, queryKeys.panel].map((queryKey) =>
        queryClient.invalidateQueries({ queryKey }),
      ),
    );

  return {
    save: useMutation({
      mutationFn: (input: SaveTaskInput) => saveTask(useCases, familyId, input),
      onSettled: refresh,
    }),
    archive: useMutation({
      mutationFn: (taskId: string) => unwrap(useCases.tasks.archiveTask.execute({ taskId })),
      onSettled: refresh,
    }),
    syncOccurrences: useMutation({
      mutationFn: (taskId: string) =>
        unwrap(useCases.tasks.syncTaskOccurrences.execute({ taskId })),
      onSettled: refresh,
    }),
  };
}
