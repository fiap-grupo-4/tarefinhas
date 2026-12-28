'use client';

import type { UseCases } from '@app/application/testing';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys, unwrap, useSession, useUseCases } from '@/shared';
import { toGroupRequest, toTaskInput, type TaskFormValues } from '../task-form';

/** What a save left undone. The task itself is always saved when these are listed. */
export type TaskPending = 'group' | 'occurrences';

export type SaveTaskInput =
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
  pending: TaskPending[];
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
  const { input: changes, childIds } = toTaskInput(input.form);
  const saved =
    input.mode === 'create'
      ? await unwrap(
          useCases.tasks.createTask.execute({
            familyId,
            task: { ...changes, id: input.draftId },
            childIds,
          }),
        )
      : await unwrap(
          useCases.tasks.updateTask.execute({
            taskId: input.taskId,
            expectedUpdatedAt: input.expectedUpdatedAt,
            changes,
            childIds,
          }),
        );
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
  return { taskId: saved.task.id, pending };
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
