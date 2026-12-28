'use client';

import { t } from '@app/i18n';
import { Banner } from '@app/ui-web';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { errorMessage, Failure, failureCode, Loading, Page, useToast } from '@/shared';
import {
  emptyTaskForm,
  taskFormFromTask,
  todayIso,
  toGroupRequest,
  type TaskFormValues,
} from '../task-form';
import {
  isUnknownOutcome,
  type SaveTaskOutcome,
  type TaskPending,
  useTaskActions,
} from '../view-models/use-task-actions';
import {
  useAllFamilyChildren,
  useTaskCategories,
  useTaskDetail,
  useTaskList,
} from '../view-models/use-task-queries';
import { RefusalNotice } from './refusal-notice';
import { type Refusal, TaskForm } from './task-form';

const PENDING_KINDS: TaskPending[] = ['group', 'occurrences'];

/** Pending work travels in the URL, so a reload of the task page still shows what is left. */
export function parsePendencies(raw: string | undefined): TaskPending[] {
  return (raw ?? '')
    .split(',')
    .filter((kind): kind is TaskPending => PENDING_KINDS.includes(kind as TaskPending));
}

type SavedTask = NonNullable<ReturnType<typeof useTaskDetail>['data']>;

interface TaskFormScreenProps {
  title: string;
  backTo: string;
  /** Absent when creating a task. */
  taskId?: string;
  pending: TaskPending[];
}

export function TaskFormScreen({ title, backTo, taskId, pending }: TaskFormScreenProps) {
  const router = useRouter();
  const toast = useToast();
  const categories = useTaskCategories();
  const children = useAllFamilyChildren();
  const tasks = useTaskList();
  const detail = useTaskDetail(taskId);
  const actions = useTaskActions();
  // The form starts from a version fetched after this mount, never from an older cache.
  const [mountedAt] = useState(() => Date.now());
  // The version the draft was written against. A refetch must not move it, or a stale draft
  // would be saved over an edit the guardian has not seen.
  const [baseline, setBaseline] = useState<SavedTask>();
  // Remounts the form with fresh values after the guardian asks to reload.
  const [revision, setRevision] = useState(0);
  const [reloadFailure, setReloadFailure] = useState<unknown>(undefined);
  // Created once per draft: a retried create reuses it, so a lost response cannot save twice.
  const [draftId] = useState(() => crypto.randomUUID());
  // A save whose answer was lost, and not confirmed since: a refusal after it must not blame others.
  const [unknownBefore, setUnknownBefore] = useState(false);
  // The group of a create whose answer was lost was never asked for: opening the task leaves it pending.
  const [groupUnconfirmed, setGroupUnconfirmed] = useState(false);
  // The URL tells a fresh visit what is pending; after that, this screen's own sync results do.
  const [occurrencesPending, setOccurrencesPending] = useState(pending.includes('occurrences'));
  const [occurrencesGenerated, setOccurrencesGenerated] = useState(false);
  if (
    taskId !== undefined &&
    baseline === undefined &&
    detail.data !== undefined &&
    detail.dataUpdatedAt >= mountedAt
  ) {
    setBaseline(detail.data);
  }

  const queries = [categories, children, tasks, ...(taskId ? [detail] : [])];
  // A failed refetch keeps the data it had, so only a failure with nothing to show blocks the form.
  // A cached task whose refresh failed has no fresh version to start from, so it blocks too.
  const unpinned = taskId !== undefined && baseline === undefined && detail.isError;
  const failed =
    queries.find((query) => query.isError && query.data === undefined) ??
    (unpinned ? detail : undefined);
  if (failed) {
    return (
      <Page title={title} backTo={backTo}>
        <Failure cause={failed.error} onRetry={failed.refetch} />
      </Page>
    );
  }
  const waitingForDetail = taskId !== undefined && baseline === undefined;
  if (waitingForDetail || queries.some((query) => query.data === undefined)) {
    return (
      <Page title={title} backTo={backTo}>
        <Loading />
      </Page>
    );
  }

  const savedTask = taskId === undefined ? undefined : baseline;
  const groupLocked = Boolean(savedTask?.task.choiceGroupId);
  const savedChildIds = savedTask?.childIds ?? [];
  // An archived child stays choosable only on the tasks that already have it, so it can be removed.
  const formChildren = (children.data ?? []).filter(
    (child) => !child.archived || savedChildIds.includes(child.id),
  );
  const initial = savedTask
    ? taskFormFromTask(savedTask.task, savedTask.childIds)
    : emptyTaskForm({ categoryId: categories.data?.[0]?.id ?? '' });

  function finish(outcome: SaveTaskOutcome) {
    // A save says what its sync left undone, so an earlier retry's notice cannot outlive it.
    setOccurrencesPending(outcome.pending.includes('occurrences'));
    setOccurrencesGenerated(false);
    if (outcome.pending.length === 0) {
      toast.show(t('parents.tasks.saved'));
      router.push(backTo);
      return;
    }
    // The next save of this draft must send the version this save produced.
    setBaseline(
      (current) => current && { ...current, task: outcome.task, updatedAt: outcome.updatedAt },
    );
    router.replace(`/tarefas/${outcome.taskId}?pendencias=${outcome.pending.join(',')}`);
  }

  async function submit(form: TaskFormValues) {
    let outcome: SaveTaskOutcome;
    try {
      outcome = await actions.save.mutateAsync(
        savedTask
          ? {
              mode: 'edit',
              taskId: savedTask.task.id,
              expectedUpdatedAt: savedTask.updatedAt,
              groupLocked,
              form,
            }
          : { mode: 'create', draftId, form },
      );
    } catch (error) {
      if (isUnknownOutcome(error)) {
        setUnknownBefore(true);
        setGroupUnconfirmed(!savedTask && Boolean(toGroupRequest(form, { groupLocked: false })));
      }
      return;
    }
    setUnknownBefore(false);
    finish(outcome);
  }

  /** Opens the task stored under the draft; the sync runs there, so a lost answer is made good. */
  async function openSaved() {
    const opened = await actions.openSaved.mutateAsync(draftId).catch(() => undefined);
    const kinds: TaskPending[] = groupUnconfirmed ? ['group'] : [];
    if (opened === 'pending') kinds.push('occurrences');
    if (opened === undefined || opened === 'archived') return;
    if (kinds.length === 0) router.push(`/tarefas/${draftId}`);
    else router.replace(`/tarefas/${draftId}?pendencias=${kinds.join(',')}`);
  }

  /** What a refused save says, and the way out it offers. Other refusals show their own message. */
  function refusalOf(): Refusal | undefined {
    if (failureCode(actions.save.error) !== 'CONFLICT') {
      return isUnknownOutcome(actions.save.error)
        ? { message: t('parents.tasks.unknownOutcome') }
        : undefined;
    }
    if (taskId === undefined) {
      return {
        message: t('parents.tasks.createConflictHint'),
        recovery: { label: t('parents.tasks.openSaved'), run: openSaved },
      };
    }
    return {
      message: t(
        unknownBefore ? 'parents.tasks.conflictAfterUnknown' : 'parents.tasks.conflictHint',
      ),
      recovery: { label: t('parents.tasks.reloadCurrent'), run: reloadCurrent },
    };
  }

  async function reloadCurrent() {
    const fresh = await detail.refetch();
    if (fresh.error) {
      setReloadFailure(fresh.error);
      return;
    }
    if (fresh.data === undefined) return;
    actions.save.reset();
    setReloadFailure(undefined);
    setUnknownBefore(false);
    setBaseline(fresh.data);
    setRevision((current) => current + 1);
    // The reload may have been the answer to a lost save: the occurrences follow the stored task.
    const synced = await actions.syncOccurrences.mutateAsync(fresh.data.task.id).then(
      () => true,
      () => false,
    );
    setOccurrencesPending(!synced);
    if (!synced) router.replace(`/tarefas/${fresh.data.task.id}?pendencias=occurrences`);
  }

  /** Generates the occurrences of the saved task. It saves nothing, so the screen stays as it is. */
  function retrySync() {
    if (!savedTask) return;
    actions.syncOccurrences.mutate(savedTask.task.id, {
      onSuccess: () => {
        setOccurrencesPending(false);
        setOccurrencesGenerated(true);
      },
    });
  }

  return (
    <Page title={title} backTo={backTo}>
      {occurrencesGenerated ? (
        // The retry button leaves with the pending notice: the focus moves to this one.
        <RefusalNotice cause={occurrencesGenerated}>
          <Banner tone="success" message={t('parents.tasks.occurrencesGenerated')} />
        </RefusalNotice>
      ) : null}
      {occurrencesPending ? (
        <Banner
          tone="warning"
          message={t('parents.tasks.pendingSync')}
          actionLabel={t('parents.tasks.retrySync')}
          onAction={retrySync}
        />
      ) : null}
      {actions.syncOccurrences.error ? (
        <RefusalNotice cause={actions.syncOccurrences.error}>
          <Banner tone="danger" message={errorMessage(actions.syncOccurrences.error)} />
        </RefusalNotice>
      ) : null}
      {pending.includes('group') ? (
        <Banner tone="warning" message={t('parents.tasks.pendingGroup')} />
      ) : null}
      {reloadFailure ? (
        <RefusalNotice cause={reloadFailure}>
          <Banner tone="danger" message={errorMessage(reloadFailure)} />
        </RefusalNotice>
      ) : null}
      {actions.openSaved.error ? (
        <RefusalNotice cause={actions.openSaved.error}>
          <Banner tone="danger" message={t('parents.tasks.storedUnavailable')} />
        </RefusalNotice>
      ) : null}
      {actions.openSaved.data === 'archived' ? (
        <RefusalNotice cause={actions.openSaved.data}>
          <Banner tone="danger" message={t('parents.tasks.storedArchived')} />
        </RefusalNotice>
      ) : null}
      <TaskForm
        key={revision}
        initial={initial}
        options={{
          categories: categories.data ?? [],
          familyChildren: formChildren,
          today: todayIso(),
          savedDate:
            savedTask?.task.recurrence.type === 'ONCE' ? savedTask.task.recurrence.date : undefined,
          groupCandidates: (tasks.data ?? [])
            .filter((entry) => !entry.task.choiceGroupId && entry.task.id !== taskId)
            .map((entry) => ({ id: entry.task.id, title: entry.task.title })),
        }}
        groupLocked={groupLocked}
        submitLabel={t('parents.tasks.save')}
        pending={actions.save.isPending}
        failure={actions.save.error}
        refusal={refusalOf()}
        onSubmit={submit}
      />
    </Page>
  );
}
