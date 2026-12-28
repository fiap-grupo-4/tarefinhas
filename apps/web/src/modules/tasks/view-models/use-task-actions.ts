'use client';

import type { UseCases } from '@app/application/testing';
import { appError } from '@app/application';
import { ok, type Task } from '@app/domain';
import { useQueryClient } from '@tanstack/react-query';
import {
  AppFailure,
  failureCode,
  queryKeys,
  unwrap,
  useAppMutation,
  useSession,
  useSessionSignal,
  useUseCases,
} from '@/shared';
import { toGroupRequest, toTaskInput, type TaskFormValues } from '../task-form';

/**
 * What a save left undone. The task itself is always saved when these are listed. A group whose
 * answer was lost may or may not exist: 'groupUnconfirmed' says so, where 'group' says it was not made.
 */
export type TaskPending = 'group' | 'groupUnconfirmed' | 'occurrences';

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

async function writeTask(
  useCases: UseCases,
  familyId: string,
  input: SaveTaskInput,
  signal: AbortSignal,
) {
  const { input: changes, childIds } = toTaskInput(input.form);
  if (input.mode === 'create') {
    return unwrap(
      useCases.tasks.createTask.execute({
        familyId,
        task: { ...changes, id: input.draftId },
        childIds,
        signal,
      }),
    );
  }
  return unwrap(
    useCases.tasks.updateTask.execute({
      taskId: input.taskId,
      expectedUpdatedAt: input.expectedUpdatedAt,
      changes,
      childIds,
      signal,
    }),
  );
}

type TaskVersion = Pick<SavedTask, 'task' | 'updatedAt'>;

/** The task as the server has it now, or nothing when it cannot be read. */
async function readVersion(useCases: UseCases, taskId: string): Promise<TaskVersion | undefined> {
  const read = await useCases.tasks.getTask.execute({ taskId });
  return read.success ? { task: read.data.task, updatedAt: read.data.updatedAt } : undefined;
}

/**
 * Saves the task first, then forms its choice group. A failed group does not undo the task, so it
 * is reported as pending instead of thrown. The task is read again after the group answer: a lost
 * answer may still have formed it, and then it is not pending.
 */
async function saveTask(
  useCases: UseCases,
  familyId: string,
  input: SaveTaskInput,
  signal: AbortSignal,
): Promise<SaveTaskOutcome> {
  const saved = await writeTask(useCases, familyId, input, signal);
  const pending: TaskPending[] = [];
  let current: TaskVersion = saved;
  const group = toGroupRequest(input.form, {
    groupLocked: input.mode === 'edit' && input.groupLocked,
  });
  if (group) {
    const formed = await useCases.tasks.createChoiceGroup.execute({
      familyId,
      title: group.title,
      taskIds: [saved.task.id, ...group.taskIds],
    });
    const version = await readVersion(useCases, saved.task.id);
    if (formed.success) current = version ?? saved;
    else if (!version) pending.push('groupUnconfirmed');
    else if (version.task.choiceGroupId) current = version;
    else pending.push('group');
  }
  if (saved.occurrencesPending) pending.push('occurrences');
  return { taskId: saved.task.id, task: current.task, updatedAt: current.updatedAt, pending };
}

function isSignal(signal: AbortSignal | undefined): signal is AbortSignal {
  return signal !== undefined;
}

/** Aborted as soon as any of the given signals is: the session ended, or the screen was left. */
function anySignal(signals: Array<AbortSignal | undefined>): AbortSignal {
  const present = signals.filter(isSignal);
  const controller = new AbortController();
  for (const signal of present) {
    if (signal.aborted) controller.abort();
    else signal.addEventListener('abort', () => controller.abort(), { once: true });
  }
  return controller.signal;
}

export type OpenedTask = 'synced' | 'pending' | 'archived';

/**
 * Opens a saved task. A lost answer leaves its occurrences ungenerated, so the sync runs here too;
 * it is idempotent. An archived task is not generated for, and an unreadable one is an error.
 */
/** Set by the screen when the guardian leaves it: an open not yet synced then does not sync. */
export interface Cancellable {
  signal?: AbortSignal | undefined;
}

async function openSavedTask(
  useCases: UseCases,
  taskId: string,
  signal: AbortSignal,
): Promise<OpenedTask> {
  const read = await useCases.tasks.getTask.execute({ taskId });
  if (!read.success) throw new AppFailure(read.error);
  if (read.data.task.archived) return 'archived';
  if (signal.aborted) {
    throw new AppFailure(appError('CANCELLED', 'The screen was left'));
  }
  const synced = await useCases.tasks.syncTaskOccurrences.execute({ taskId });
  return synced.success ? 'synced' : 'pending';
}

export function useTaskActions() {
  const useCases = useUseCases();
  const queryClient = useQueryClient();
  const session = useSession().data;
  const familyId = session?.status === 'GUARDIAN' ? session.familyId : '';
  // Ends when the person or family changes: a save or an open not sent yet is then not sent.
  const sessionSignal = useSessionSignal();

  // Occurrences of the home screens change with any task write. It is not awaited: a screen that
  // waits for the refetches looks stuck while the answer is already here.
  const refresh = () => {
    for (const queryKey of [queryKeys.tasks, queryKeys.day, queryKeys.panel]) {
      void queryClient.invalidateQueries({ queryKey });
    }
  };

  // Every command goes through sendNow: offline, it fails at once and sends nothing that could run
  // later, when the network comes back, for a screen the guardian has already left.
  return {
    save: useAppMutation(
      async (input: SaveTaskInput) =>
        ok(await saveTask(useCases, familyId, input, sessionSignal)),
      { onSettled: refresh },
    ),
    openSaved: useAppMutation(
      async ({ taskId, signal }: { taskId: string } & Cancellable) =>
        ok(await openSavedTask(useCases, taskId, anySignal([sessionSignal, signal]))),
      { onSettled: refresh },
    ),
    archive: useAppMutation(
      ({ taskId, signal }: { taskId: string } & Cancellable) =>
        useCases.tasks.archiveTask.execute({
          taskId,
          signal: anySignal([sessionSignal, signal]),
        }),
      { onSettled: refresh },
    ),
    syncOccurrences: useAppMutation(
      (taskId: string) => useCases.tasks.syncTaskOccurrences.execute({ taskId }),
      { onSettled: refresh },
    ),
  };
}
