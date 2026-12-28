'use client';

import type { UseCases } from '@app/application/testing';
import type { Task } from '@app/domain';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AppFailure, failureCode, queryKeys, unwrap, useSession, useUseCases } from '@/shared';
import { toGroupRequest, toTaskInput, type TaskFormValues } from '../task-form';

/** What a save left undone. The task itself is always saved when these are listed. */
export type TaskPending = 'group' | 'occurrences';

export type SaveTaskInput =
  /** `draftId` is stable for the whole draft, so a save sent again can never store a second task. */
  | { mode: 'create'; draftId: string; form: TaskFormValues }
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

/** Refusals that leave it unknown whether the server stored the task. */
const UNKNOWN_OUTCOME_CODES = ['NETWORK_ERROR', 'REMOTE_ERROR', 'INTERNAL_ERROR'];

export function isUnknownOutcome(error: unknown): boolean {
  const code = failureCode(error);
  return code !== undefined && UNKNOWN_OUTCOME_CODES.includes(code);
}

/** What a write stores: the task, its version, and whether its occurrences still need a sync. */
interface SavedTask {
  task: Task;
  updatedAt: string;
  occurrencesPending: boolean;
}

async function writeTask(useCases: UseCases, familyId: string, input: SaveTaskInput) {
  const { input: changes, childIds } = toTaskInput(input.form);
  if (input.mode === 'create') {
    return unwrap(
      useCases.tasks.createTask.execute({
        familyId,
        task: { ...changes, id: input.draftId },
        childIds,
      }),
    );
  }
  return unwrap(
    useCases.tasks.updateTask.execute({
      taskId: input.taskId,
      expectedUpdatedAt: input.expectedUpdatedAt,
      changes,
      childIds,
    }),
  );
}

/**
 * Forming the group writes the task again. When that read fails the save has already happened, so
 * the last known version stands and the save is not reported as failed.
 */
async function versionAfterGroup(
  useCases: UseCases,
  taskId: string,
  known: Pick<SavedTask, 'task' | 'updatedAt'>,
): Promise<Pick<SavedTask, 'task' | 'updatedAt'>> {
  const read = await useCases.tasks.getTask.execute({ taskId });
  return read.success && read.data
    ? { task: read.data.task, updatedAt: read.data.updatedAt }
    : known;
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
  const saved = await writeTask(useCases, familyId, input);
  const pending: TaskPending[] = [];
  let current: Pick<SavedTask, 'task' | 'updatedAt'> = saved;
  const group = toGroupRequest(input.form, {
    groupLocked: input.mode === 'edit' && input.groupLocked,
  });
  if (group) {
    const formed = await useCases.tasks.createChoiceGroup.execute({
      familyId,
      title: group.title,
      taskIds: [saved.task.id, ...group.taskIds],
    });
    if (formed.success) current = await versionAfterGroup(useCases, saved.task.id, saved);
    else pending.push('group');
  }
  if (saved.occurrencesPending) pending.push('occurrences');
  return { taskId: saved.task.id, task: current.task, updatedAt: current.updatedAt, pending };
}

export type OpenedTask = 'synced' | 'pending' | 'archived';

/**
 * Opens a saved task. A lost answer leaves its occurrences ungenerated, so the sync runs here too;
 * it is idempotent. An archived task is not generated for, and an unreadable one is an error.
 */
async function openSavedTask(useCases: UseCases, taskId: string): Promise<OpenedTask> {
  const read = await useCases.tasks.getTask.execute({ taskId });
  if (!read.success) throw new AppFailure(read.error);
  if (!read.data || read.data.task.archived) return 'archived';
  const synced = await useCases.tasks.syncTaskOccurrences.execute({ taskId });
  return synced.success ? 'synced' : 'pending';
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
    openSaved: useMutation({
      mutationFn: (taskId: string) => openSavedTask(useCases, taskId),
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
