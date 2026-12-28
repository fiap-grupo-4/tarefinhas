'use client';

import { t } from '@app/i18n';
import { Banner } from '@app/ui-web';
import { useRouter } from 'next/navigation';
import { errorMessage, Failure, Loading, Page, useToast } from '@/shared';
import { emptyTaskForm, taskFormFromTask, type TaskFormValues } from '../task-form';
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

  const queries = [categories, familyChildren, tasks, ...(taskId ? [detail] : [])];
  const failed = queries.find((query) => query.isError);
  if (failed) {
    return (
      <Page title={title} backTo={backTo}>
        <Failure cause={failed.error} onRetry={failed.refetch} />
      </Page>
    );
  }
  if (queries.some((query) => query.data === undefined)) {
    return (
      <Page title={title} backTo={backTo}>
        <Loading />
      </Page>
    );
  }

  const savedTask = detail.data;
  const groupLocked = Boolean(savedTask?.task.choiceGroupId);
  const initial = savedTask
    ? taskFormFromTask(savedTask.task, savedTask.childIds)
    : emptyTaskForm({ categoryId: categories.data?.[0]?.id ?? '' });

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
        : { mode: 'create', form },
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
        initial={initial}
        options={{
          categories: categories.data ?? [],
          familyChildren: familyChildren.data ?? [],
          groupCandidates: (tasks.data ?? [])
            .filter((entry) => !entry.task.choiceGroupId && entry.task.id !== taskId)
            .map((entry) => ({ id: entry.task.id, title: entry.task.title })),
        }}
        groupLocked={groupLocked}
        submitLabel={t('parents.tasks.save')}
        pending={actions.save.isPending}
        failure={actions.save.error}
        onSubmit={submit}
      />
    </Page>
  );
}
