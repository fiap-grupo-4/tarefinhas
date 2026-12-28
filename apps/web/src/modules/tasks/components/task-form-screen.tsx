'use client';

import { t } from '@app/i18n';
import { Banner } from '@app/ui-web';
import { useRouter } from 'next/navigation';
import { onlineManager } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import {
  AppFailure,
  errorMessage,
  Failure,
  failureCode,
  focusHeading,
  Loading,
  Page,
  useToast,
} from '@/shared';
import { emptyTaskForm, taskFormFromTask, todayIso, type TaskFormValues } from '../task-form';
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
import { isFocusFree, RefusalNotice, ResultNotice } from './refusal-notice';
import { LeaveGuard } from './leave-guard';
import { type Refusal, TaskForm } from './task-form';
import { toGroupRequest } from '../task-form';

const PENDING_KINDS: TaskPending[] = ['group', 'groupUnconfirmed', 'occurrences'];
const GROUP_KINDS: TaskPending[] = ['group', 'groupUnconfirmed'];

/** Pending work travels in the URL, so a reload of the task page still shows what is left. */
export function parsePendencies(raw: string | undefined): TaskPending[] {
  return (raw ?? '')
    .split(',')
    .filter((kind): kind is TaskPending => PENDING_KINDS.includes(kind as TaskPending));
}

const groupKindOf = (kinds: TaskPending[]) => kinds.find((kind) => GROUP_KINDS.includes(kind));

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
  // The notices below are this screen's own state, set by each save and each sync it runs. The URL
  // only tells a fresh visit what is pending: Next keeps this instance when the query changes.
  const [groupPending, setGroupPending] = useState<TaskPending | undefined>(groupKindOf(pending));
  const [occurrencesPending, setOccurrencesPending] = useState(pending.includes('occurrences'));
  // Each finished save is a new notice: a second pending sync moves the focus to its banner too.
  const [savesFinished, setSavesFinished] = useState(0);
  const [occurrencesGenerated, setOccurrencesGenerated] = useState(false);
  const [archivedWhileEditing, setArchivedWhileEditing] = useState(false);
  // A group asked by a save whose answer was lost: the screen does not know whether it was formed.
  const [groupUnknown, setGroupUnknown] = useState(false);
  // The sync notices leave the focus alone unless it is free; the retry button keeps it on its own.
  const retryArea = useRef<HTMLDivElement>(null);
  // A read still waiting when the guardian leaves must not lead to a save.
  const [leaving] = useState(() => new LeaveGuard());

  useEffect(() => {
    leaving.reopen();
    return () => leaving.leave();
  }, [leaving]);

  // The form remounts on reload, which takes the focus with the button that asked for it.
  useEffect(() => {
    if (revision > 0 && isFocusFree()) focusHeading();
  }, [revision]);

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
  // Archived on load, or archived while the guardian edited (the reload tells it).
  const archivedOnOpen = Boolean(savedTask?.task.archived);
  const archived = archivedWhileEditing || archivedOnOpen;
  const savedChildIds = savedTask?.childIds ?? [];
  // An archived child stays choosable only on the tasks that already have it, so it can be removed.
  const formChildren = (children.data ?? []).filter(
    (child) => !child.archived || savedChildIds.includes(child.id),
  );
  const initial = savedTask
    ? taskFormFromTask(savedTask.task, savedTask.childIds)
    : emptyTaskForm({ categoryId: categories.data?.[0]?.id ?? '' });

  function finish(outcome: SaveTaskOutcome) {
    // Each save says what its own sync and group left undone, so no earlier notice outlives it.
    setSavesFinished((count) => count + 1);
    setOccurrencesPending(outcome.pending.includes('occurrences'));
    setOccurrencesGenerated(false);
    setGroupPending(groupKindOf(outcome.pending));
    setGroupUnknown(false);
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

  /** A save answer that comes after the guardian left: the screen is gone, so a toast says it. */
  function saidAfterLeaving(outcome: SaveTaskOutcome, title: string) {
    toast.show(
      outcome.pending.length === 0
        ? t('parents.tasks.saved')
        : t('parents.tasks.pendingAfterLeaving', { title }),
    );
  }

  async function submit(form: TaskFormValues) {
    // An archived task cannot be saved: its notice stays on screen, and nothing is reported as saved.
    if (archived) return;
    const input = savedTask
      ? {
          mode: 'edit' as const,
          taskId: savedTask.task.id,
          expectedUpdatedAt: savedTask.updatedAt,
          groupLocked,
          form,
        }
      : { mode: 'create' as const, draftId, form };
    // A pressed save is sent even if the guardian leaves while it is read: the answer is then a toast.
    try {
      const outcome = await actions.save.mutateAsync(input);
      if (leaving.hasLeft()) {
        saidAfterLeaving(outcome, form.title);
        return;
      }
      setUnknownBefore(false);
      finish(outcome);
    } catch (error) {
      if (leaving.hasLeft()) {
        toast.show(
          t('parents.tasks.saveFailedAfterLeaving', {
            title: form.title,
            reason: errorMessage(error),
          }),
        );
        return;
      }
      if (!isUnknownOutcome(error)) return;
      setUnknownBefore(true);
      // The group comes after the task: when the task answer was lost, the group was never asked for.
      // Neither the task nor the group is confirmed, so no notice may say that one of them was saved.
      const groupAsked = !groupLocked && Boolean(toGroupRequest(form, { groupLocked: false }));
      if (groupAsked) {
        setGroupPending(undefined);
        setGroupUnknown(true);
      }
    }
  }

  /** Opens the task stored under the draft; the sync runs there, so a lost answer is made good. */
  function openSaved() {
    actions.openSaved.mutate(
      { taskId: draftId, signal: leaving.signal },
      {
        onSuccess: (opened) => {
          if (opened === 'archived') return;
          // An unknown group is still open: the stored task says whether it was formed.
          const groupOpen = groupPending ?? (groupUnknown ? 'group' : undefined);
          const kinds: TaskPending[] = groupOpen ? [groupOpen] : [];
          if (opened === 'pending') kinds.push('occurrences');
          if (kinds.length === 0) router.push(`/tarefas/${draftId}`);
          else router.replace(`/tarefas/${draftId}?pendencias=${kinds.join(',')}`);
        },
      },
    );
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
        recovery: { label: t('parents.tasks.openSaved'), onAction: openSaved },
      };
    }
    return {
      message: t(
        unknownBefore ? 'parents.tasks.conflictAfterUnknown' : 'parents.tasks.conflictHint',
      ),
      recovery: { label: t('parents.tasks.reloadCurrent'), onAction: reloadCurrent },
    };
  }

  async function reloadCurrent() {
    // Offline, the refetch would wait and replace what is typed once the network returns: say so now.
    if (!onlineManager.isOnline()) {
      setReloadFailure(new AppFailure({ code: 'NETWORK_ERROR', message: 'Offline' }));
      return;
    }
    const fresh = await detail.refetch();
    if (fresh.error) {
      setReloadFailure(fresh.error);
      return;
    }
    if (fresh.data === undefined) return;
    actions.save.reset();
    setReloadFailure(undefined);
    setUnknownBefore(false);
    if (fresh.data.task.archived) {
      // The draft stays on screen: it cannot be saved any more, and the guardian can copy it out.
      setArchivedWhileEditing(true);
      return;
    }
    setArchivedWhileEditing(false);
    setBaseline(fresh.data);
    // A group the reloaded task has is formed; otherwise the group that was open stays open.
    const groupOpen = groupPending ?? (groupUnknown ? 'group' : undefined);
    setGroupUnknown(false);
    setGroupPending(fresh.data.task.choiceGroupId ? undefined : groupOpen);
    setOccurrencesGenerated(false);
    setRevision((current) => current + 1);
    // The reload may have been the answer to a lost save: the occurrences follow the stored task.
    actions.syncOccurrences.mutate(fresh.data.task.id, {
      onSuccess: () => setOccurrencesPending(false),
      onError: () => {
        setOccurrencesPending(true);
        router.replace(`/tarefas/${fresh.data.task.id}?pendencias=occurrences`);
      },
    });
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
      {actions.openSaved.isPending ? (
        <Banner tone="info" message={t('parents.tasks.openingSaved')} />
      ) : null}
      {occurrencesGenerated ? (
        // The retry button leaves with the pending notice: the focus moves to this one, if it is free.
        <ResultNotice cause={occurrencesGenerated} ownArea={retryArea}>
          <Banner tone="success" message={t('parents.tasks.occurrencesGenerated')} />
        </ResultNotice>
      ) : null}
      <div ref={retryArea}>
        {occurrencesPending ? (
          <ResultNotice
            cause={savesFinished > 0 ? savesFinished : undefined}
            ownArea={retryArea}
          >
            <Banner
              tone="warning"
              message={t('parents.tasks.pendingSync')}
              actionLabel={t('parents.tasks.retrySync')}
              onAction={retrySync}
            />
          </ResultNotice>
        ) : null}
      </div>
      {actions.syncOccurrences.error ? (
        <ResultNotice cause={actions.syncOccurrences.error} ownArea={retryArea}>
          <Banner tone="danger" message={errorMessage(actions.syncOccurrences.error)} />
        </ResultNotice>
      ) : null}
      {groupPending === 'group' ? (
        <ResultNotice cause={groupPending}>
          <Banner tone="warning" message={t('parents.tasks.pendingGroup')} />
        </ResultNotice>
      ) : null}
      {groupPending === 'groupUnconfirmed' ? (
        <ResultNotice cause={groupPending}>
          <Banner tone="warning" message={t('parents.tasks.groupUnconfirmed')} />
        </ResultNotice>
      ) : null}
      {groupUnknown ? (
        <ResultNotice cause={groupUnknown}>
          <Banner tone="warning" message={t('parents.tasks.groupUnknown')} />
        </ResultNotice>
      ) : null}
      {reloadFailure ? (
        <RefusalNotice cause={reloadFailure}>
          <Banner tone="danger" message={errorMessage(reloadFailure)} />
        </RefusalNotice>
      ) : null}
      {archived ? (
        <RefusalNotice cause={archived}>
          <Banner
            tone="danger"
            message={t(
              archivedWhileEditing
                ? 'parents.tasks.archivedWhileEditing'
                : 'parents.tasks.archivedOnOpen',
            )}
          />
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
