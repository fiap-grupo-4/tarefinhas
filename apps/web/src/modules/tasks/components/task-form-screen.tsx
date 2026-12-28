'use client';

import { t } from '@app/i18n';
import { Banner } from '@app/ui-web';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { errorMessage, Failure, Loading, Page, useToast } from '@/shared';
import { emptyTaskForm, taskFormFromTask, todayIso, type TaskFormValues } from '../task-form';
import {
  type SaveTaskOutcome,
  type TaskPending,
  useTaskActions,
} from '../view-models/use-task-actions';
import {
  useFamilyChildren,
  useTaskCategories,
  useTaskDetail,
  useTaskList,
} from '../view-models/use-task-queries';
import { TaskForm } from './task-form';

type SavedTask = NonNullable<ReturnType<typeof useTaskDetail>['data']>;

const PENDING_KINDS: TaskPending[] = ['group', 'occurrences'];

/** Pending work travels in the URL, so a reload of the task page still shows what is left. */
export function parsePendencies(raw: string | undefined): TaskPending[] {
  return (raw ?? '')
    .split(',')
    .filter((kind): kind is TaskPending => PENDING_KINDS.includes(kind as TaskPending));
}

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
  const familyChildren = useFamilyChildren();
  const tasks = useTaskList();
  const detail = useTaskDetail(taskId);
  const actions = useTaskActions();
  // The version the draft was written against. A refetch must not move it, or a stale draft
  // would be saved over an edit the guardian has not seen.
  const [baseline, setBaseline] = useState<SavedTask>();
  // Remounts the form with fresh values after the guardian asks to reload.
  const [revision, setRevision] = useState(0);
  // Created once per draft: a retried create reuses it, so a lost response cannot save twice.
  const [draftId] = useState(() => crypto.randomUUID());
  if (taskId !== undefined && baseline === undefined && detail.data !== undefined) {
    setBaseline(detail.data);
  }

  const queries = [categories, familyChildren, tasks, ...(taskId ? [detail] : [])];
  // A failed refetch keeps the data it had, so only a failure with nothing to show blocks the form.
  const failed = queries.find((query) => query.isError && query.data === undefined);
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
  const initial = savedTask
    ? taskFormFromTask(savedTask.task, savedTask.childIds)
    : emptyTaskForm({ categoryId: categories.data?.[0]?.id ?? '' });

  async function reloadCurrent() {
    const fresh = await detail.refetch();
    if (fresh.data === undefined) return;
    actions.save.reset();
    setBaseline(fresh.data);
    setRevision((current) => current + 1);
  }

  function finish(outcome: SaveTaskOutcome) {
    if (outcome.pending.length === 0) {
      toast.show(t('parents.tasks.saved'));
      router.push(backTo);
      return;
    }
    router.replace(`/tarefas/${outcome.taskId}?pendencias=${outcome.pending.join(',')}`);
  }

  async function submit(form: TaskFormValues) {
    const outcome = await actions.save.mutateAsync(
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
    finish(outcome);
  }

  function retrySync() {
    if (!taskId) return;
    actions.syncOccurrences.mutate(taskId, {
      onSuccess: () =>
        finish({ taskId, pending: pending.filter((kind) => kind !== 'occurrences') }),
    });
  }

  return (
    <Page title={title} backTo={backTo}>
      {pending.includes('occurrences') ? (
        <Banner
          tone="warning"
          message={t('parents.tasks.pendingSync')}
          actionLabel={t('parents.tasks.retrySync')}
          onAction={retrySync}
        />
      ) : null}
      {actions.syncOccurrences.error ? (
        <Banner tone="danger" message={errorMessage(actions.syncOccurrences.error)} />
      ) : null}
      {pending.includes('group') ? (
        <Banner tone="warning" message={t('parents.tasks.pendingGroup')} />
      ) : null}
      <TaskForm
        key={revision}
        initial={initial}
        options={{
          categories: categories.data ?? [],
          familyChildren: familyChildren.data ?? [],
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
        onSubmit={submit}
        onReload={reloadCurrent}
      />
    </Page>
  );
}
