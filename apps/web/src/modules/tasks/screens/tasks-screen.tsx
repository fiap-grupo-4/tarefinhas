'use client';

import type { Child, Task } from '@app/domain';
import { t } from '@app/i18n';
import { Banner, Button, Dialog, EmptyState, Heading } from '@app/ui-web';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import {
  errorMessage,
  failureCode,
  focusHeading,
  isFocusLost,
  Page,
  QueryState,
  useToast,
} from '@/shared';
import { TaskRow } from '../components/task-row';
import styles from '../components/tasks.module.css';
import { useTaskActions } from '../view-models/use-task-actions';
import { useAllFamilyChildren, useTaskList } from '../view-models/use-task-queries';

const ALL = 'ALL';

function failedForText(failure: TaskFailure) {
  return t('parents.tasks.failedFor', { title: failure.title, reason: failure.message });
}

interface SyncPending {
  taskId: string;
  title: string;
}

/** A command that failed for one task. It is named, because the dialog may have gone by then. */
interface TaskFailure {
  taskId: string;
  title: string;
  message: string;
}

export function TasksScreen() {
  const router = useRouter();
  const toast = useToast();
  const tasks = useTaskList();
  const children = useAllFamilyChildren();
  const actions = useTaskActions();
  const [filter, setFilter] = useState(ALL);
  const [archiving, setArchiving] = useState<Task>();
  const [dialogError, setDialogError] = useState<TaskFailure>();
  const [sending, setSending] = useState<string[]>([]);
  const [syncPending, setSyncPending] = useState<SyncPending[]>([]);
  const [failures, setFailures] = useState<TaskFailure[]>([]);
  // The dialog as an answer that arrives later sees it: it closes only for the task it was opened for.
  const openTask = useRef<Task | undefined>(undefined);
  // One archive per task at a time: a second press on it sends nothing. Closing the dialog aborts
  // the archive that has not been sent yet, so a read that answers later cannot end in a save.
  const archiveInFlight = useRef(new Map<string, AbortController>());
  // One retry per task at a time.
  const syncInFlight = useRef(new Set<string>());
  // The archived row leaves the list, and the dialog gives back the focus to it: the heading takes it.
  const headingFocus = useRef(false);
  const headingIfLost = useRef(false);
  // Answers that come after the guardian left the list cannot change it: they go to a toast.
  const listed = useRef(true);

  useEffect(() => {
    listed.current = true;
    return () => {
      listed.current = false;
    };
  }, []);

  useEffect(() => {
    if (!headingIfLost.current) return;
    headingIfLost.current = false;
    if (isFocusLost()) focusHeading();
  }, [tasks.dataUpdatedAt]);

  useEffect(() => {
    if (archiving || !headingFocus.current) return;
    headingFocus.current = false;
    focusHeading();
  }, [archiving]);

  function showDialog(task: Task | undefined) {
    openTask.current = task;
    setArchiving(task);
  }

  function closeDialog() {
    if (openTask.current) cancelArchive(openTask.current.id);
    showDialog(undefined);
  }

  /** Forgets the archive of a task that was not sent yet, so its next press is not lost. */
  function cancelArchive(taskId: string) {
    archiveInFlight.current.get(taskId)?.abort();
    archiveInFlight.current.delete(taskId);
    setSending((current) => current.filter((id) => id !== taskId));
  }

  /** A failure replaces the earlier one of the same task, so each task keeps one banner. */
  function keepFailure(failure: TaskFailure) {
    setFailures((current) => [
      ...current.filter((entry) => entry.taskId !== failure.taskId),
      failure,
    ]);
  }

  function openArchive(task: Task) {
    setDialogError(undefined);
    showDialog(task);
  }

  async function archive(task: Task) {
    if (archiveInFlight.current.has(task.id)) return;
    const controller = new AbortController();
    archiveInFlight.current.set(task.id, controller);
    setSending((current) => [...current, task.id]);
    try {
      const saved = await actions.archive.mutateAsync({
        taskId: task.id,
        signal: controller.signal,
      });
      const stillOpen = openTask.current?.id === task.id;
      toast.show(
        stillOpen
          ? t('parents.tasks.archivedToast')
          : t('parents.tasks.archivedToastNamed', { title: task.title }),
      );
      setFailures((current) => current.filter((failure) => failure.taskId !== task.id));
      if (saved.occurrencesPending && listed.current) {
        setSyncPending((current) => [...current, { taskId: task.id, title: task.title }]);
      } else if (saved.occurrencesPending) {
        toast.show(t('parents.tasks.pendingSyncArchive', { title: task.title }));
      }
      if (stillOpen) {
        showDialog(undefined);
        headingFocus.current = true;
      } else if (listed.current) {
        // The row leaves with the list refetch, which is when a lost focus shows.
        headingIfLost.current = true;
      }
    } catch (error) {
      // Cancelled by closing the dialog before the save: nothing was sent, so nothing is said.
      if (failureCode(error) === 'CANCELLED') return;
      const failure = { taskId: task.id, title: task.title, message: errorMessage(error) };
      if (!listed.current) toast.show(failedForText(failure));
      else if (openTask.current?.id === task.id) setDialogError(failure);
      else keepFailure(failure);
    } finally {
      // A cancelled attempt must not clear the attempt that replaced it.
      if (archiveInFlight.current.get(task.id) === controller) {
        archiveInFlight.current.delete(task.id);
        setSending((current) => current.filter((id) => id !== task.id));
      }
    }
  }

  async function retrySync(item: SyncPending) {
    if (syncInFlight.current.has(item.taskId)) return;
    syncInFlight.current.add(item.taskId);
    try {
      await actions.syncOccurrences.mutateAsync(item.taskId);
      setSyncPending((current) => current.filter((pending) => pending.taskId !== item.taskId));
      setFailures((current) => current.filter((failure) => failure.taskId !== item.taskId));
    } catch (error) {
      const failure = { taskId: item.taskId, title: item.title, message: errorMessage(error) };
      if (listed.current) keepFailure(failure);
      else toast.show(failedForText(failure));
    } finally {
      syncInFlight.current.delete(item.taskId);
    }
  }

  return (
    <Page title={t('parents.titles.tasks')}>
      <div className={styles.header}>
        <p className={styles.subtitle}>{t('parents.tasks.editHint')}</p>
        <Button
          iconName="plus"
          label={t('parents.tasks.newTaskAction')}
          onPress={() => router.push('/tarefas/nova')}
        />
      </div>
      {syncPending.map((item) => (
        <Banner
          key={item.taskId}
          tone="warning"
          message={t('parents.tasks.pendingSyncArchive', { title: item.title })}
          actionLabel={t('parents.tasks.retrySync')}
          onAction={() => void retrySync(item)}
        />
      ))}
      {failures.map((failure, index) => (
        <Banner
          key={`${failure.taskId}-${index}`}
          tone="danger"
          message={t('parents.tasks.failedFor', { title: failure.title, reason: failure.message })}
        />
      ))}
      <QueryState
        query={tasks}
        isEmpty={(list) => list.length === 0}
        empty={
          <EmptyState
            title={t('parents.tasks.empty')}
            actionLabel={t('parents.tasks.new')}
            onAction={() => router.push('/tarefas/nova')}
          />
        }
      >
        {(list) => (
          <QueryState query={children}>
            {(familyChildren) => (
              <TaskSections
                list={list}
                familyChildren={familyChildren}
                filter={filter}
                onFilter={setFilter}
                onArchive={openArchive}
              />
            )}
          </QueryState>
        )}
      </QueryState>
      <Dialog
        open={archiving !== undefined}
        title={t('parents.tasks.archiveTitle', { title: archiving?.title ?? '' })}
        description={t('parents.tasks.archiveHint')}
        onClose={closeDialog}
        closeLabel={t('common.actions.close')}
        primaryAction={{
          label: t('parents.tasks.archive'),
          variant: 'primary',
          // Busy keeps the focus on the button; the guard in archive sends nothing on a second press.
          busy: archiving !== undefined && sending.includes(archiving.id),
          onPress: () => {
            if (archiving) void archive(archiving);
          },
        }}
        secondaryAction={{
          label: t('common.actions.cancel'),
          onPress: closeDialog,
        }}
      >
        {dialogError && dialogError.taskId === archiving?.id ? (
          <Banner tone="danger" message={dialogError.message} />
        ) : null}
      </Dialog>
    </Page>
  );
}

interface TaskSectionsProps {
  list: { task: Task; childIds: string[] }[];
  familyChildren: Child[];
  filter: string;
  onFilter: (filter: string) => void;
  onArchive: (task: Task) => void;
}

function TaskSections({ list, familyChildren, filter, onFilter, onArchive }: TaskSectionsProps) {
  const activeChildren = familyChildren.filter((child) => !child.archived);
  const shownChildren =
    filter === ALL ? familyChildren : familyChildren.filter((c) => c.id === filter);
  const filterOptions = [{ id: ALL, nickname: t('parents.tasks.all') }, ...activeChildren];
  return (
    <>
      <p className={styles.subtitle}>
        {list.length === 1
          ? t('parents.tasks.countOne')
          : t('parents.tasks.countMany', { count: list.length })}
      </p>
      <div className={styles.pillGroup} role="group" aria-label={t('parents.tasks.filterLabel')}>
        {filterOptions.map((option) => {
          const selected = filter === option.id;
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={selected}
              className={`${styles.pillToggle} ${selected ? styles.pillSelected : ''}`}
              onClick={() => onFilter(option.id)}
            >
              {option.nickname}
            </button>
          );
        })}
      </div>
      {shownChildren.map((child) => {
        const own = list.filter((entry) => entry.childIds.includes(child.id));
        if (own.length === 0) {
          return filter === child.id ? (
            <p key={child.id} className={styles.subtitle}>
              {t('parents.tasks.childEmpty', { name: child.nickname })}
            </p>
          ) : null;
        }
        return (
          <section
            key={child.id}
            aria-label={
              child.archived
                ? t('parents.tasks.archivedChild', { name: child.nickname })
                : child.nickname
            }
            className={styles.sections}
          >
            <Heading level={2}>
              {child.archived
                ? t('parents.tasks.archivedChild', { name: child.nickname })
                : child.nickname}
            </Heading>
            <ul className={styles.list}>
              {own.map((entry) => (
                <TaskRow key={entry.task.id} task={entry.task} onArchive={onArchive} />
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}
