'use client';

import type { UseCases } from '@app/application/testing';
import type { Task } from '@app/domain';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AppFailure, queryKeys, unwrap, useSession, useUseCases } from '@/shared';
import { taskFormFromTask, toGroupRequest, toTaskInput, type TaskFormValues } from '../task-form';

/** What a save left undone. The task itself is always saved when these are listed. */
export type TaskPending = 'group' | 'occurrences';

/**
 * `attempts` is every draft the guardian has sent for this task, the current one last. A lost
 * response can leave any of them stored, and a retry must recognise it.
 */
export type SaveTaskInput =
  | { mode: 'create'; draftId: string; form: TaskFormValues; attempts: TaskFormValues[] }
  | {
      mode: 'edit';
      taskId: string;
      expectedUpdatedAt: string;
      form: TaskFormValues;
      groupLocked: boolean;
      attempts: TaskFormValues[];
    };

export interface SaveTaskOutcome {
  taskId: string;
  task: Task;
  /** The version the stored task has now: the next save of this draft must send it. */
  updatedAt: string;
  pending: TaskPending[];
}

type CreateInput = Extract<SaveTaskInput, { mode: 'create' }>;
type EditInput = Extract<SaveTaskInput, { mode: 'edit' }>;
type StoredTask = { task: Task; childIds: string[]; updatedAt: string };

/** The stored task is one of ours when it is not archived and equals a draft this guardian sent. */
function isOneOfAttempts(stored: { task: Task; childIds: string[] }, attempts: TaskFormValues[]) {
  if (stored.task.archived) return false;
  return attempts.some((attempt) => sameContent(stored, attempt));
}

function sameContent(stored: { task: Task; childIds: string[] }, form: TaskFormValues): boolean {
  const written = toTaskInput(form);
  const current = toTaskInput(taskFormFromTask(stored.task, stored.childIds));
  return (
    JSON.stringify(written.input) === JSON.stringify(current.input) &&
    [...written.childIds].sort().join() === [...current.childIds].sort().join()
  );
}

/**
 * A save refused as a conflict may be our own lost response. When the stored task is one of the
 * drafts sent, it is ours: the save finishes against its version, or is reported as saved when it
 * already holds this draft. A failed read is a network error, not a conflict. Anything else is a
 * real conflict, and the caller reports it.
 */
async function resumeOwnSave(
  useCases: UseCases,
  taskId: string,
  form: TaskFormValues,
  attempts: TaskFormValues[],
): Promise<SaveResult | undefined> {
  const fetched = await useCases.tasks.getTask.execute({ taskId });
  if (!fetched.success) throw new AppFailure(fetched.error);
  const stored: StoredTask | undefined = fetched.data;
  if (!stored || !isOneOfAttempts(stored, attempts)) return undefined;
  if (sameContent(stored, form)) {
    return { task: stored.task, updatedAt: stored.updatedAt, occurrencesPending: false };
  }
  const { input: changes, childIds } = toTaskInput(form);
  return unwrap(
    useCases.tasks.updateTask.execute({
      taskId,
      expectedUpdatedAt: stored.updatedAt,
      changes,
      childIds,
    }),
  );
}

type SaveResult = { task: Task; updatedAt: string; occurrencesPending: boolean };

async function createOrResume(useCases: UseCases, familyId: string, input: CreateInput) {
  const { input: changes, childIds } = toTaskInput(input.form);
  const request = { familyId, task: { ...changes, id: input.draftId }, childIds };
  const created = await useCases.tasks.createTask.execute(request);
  if (created.success) return created.data;
  if (created.error.code !== 'CONFLICT') throw new AppFailure(created.error);
  const resumed = await resumeOwnSave(useCases, input.draftId, input.form, input.attempts);
  if (resumed) return resumed;
  throw new AppFailure(created.error);
}

async function editTask(useCases: UseCases, input: EditInput): Promise<SaveResult> {
  const { input: changes, childIds } = toTaskInput(input.form);
  const updated = await useCases.tasks.updateTask.execute({
    taskId: input.taskId,
    expectedUpdatedAt: input.expectedUpdatedAt,
    changes,
    childIds,
  });
  if (updated.success) return updated.data;
  if (updated.error.code !== 'CONFLICT') throw new AppFailure(updated.error);
  const resumed = await resumeOwnSave(useCases, input.taskId, input.form, input.attempts);
  if (resumed) return resumed;
  throw new AppFailure(updated.error);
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
  let updatedAt = saved.updatedAt;
  const group = toGroupRequest(input.form, {
    groupLocked: input.mode === 'edit' && input.groupLocked,
  });
  if (group) {
    const formed = await useCases.tasks.createChoiceGroup.execute({
      familyId,
      title: group.title,
      taskIds: [saved.task.id, ...group.taskIds],
    });
    if (formed.success) {
      // Forming the group writes the task again: the next save must carry the version it left.
      const current = await useCases.tasks.getTask.execute({ taskId: saved.task.id });
      if (!current.success) throw new AppFailure(current.error);
      updatedAt = current.data.updatedAt;
    } else {
      pending.push('group');
    }
  }
  if (saved.occurrencesPending) pending.push('occurrences');
  return { taskId: saved.task.id, task: saved.task, updatedAt, pending };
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
