'use client';

import type { Child, Task } from '@app/domain';
import { t } from '@app/i18n';
import { Banner, Button, Dialog, EmptyState, Heading } from '@app/ui-web';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { errorMessage, focusHeading, Page, QueryState, useToast } from '@/shared';
import { TaskRow } from '../components/task-row';
import styles from '../components/tasks.module.css';
import { useTaskActions } from '../view-models/use-task-actions';
import { useAllFamilyChildren, useTaskList } from '../view-models/use-task-queries';

const ALL = 'ALL';

interface SyncPending {
  taskId: string;
  title: string;
}

export function TasksScreen() {
  const router = useRouter();
  const toast = useToast();
  const tasks = useTaskList();
  const children = useAllFamilyChildren();
  const actions = useTaskActions();
  const [filter, setFilter] = useState(ALL);
  const [archiving, setArchiving] = useState<Task>();
  const [syncPending, setSyncPending] = useState<SyncPending[]>([]);
  // A ref, not the pending state: two presses before the redraw must still send one archive.
  const archiveSent = useRef(false);
  // The archived row leaves the list, and the dialog gives back the focus to it: the heading takes it.
  const headingFocus = useRef(false);

  useEffect(() => {
    if (archiving || !headingFocus.current) return;
    headingFocus.current = false;
    focusHeading();
  }, [archiving]);

  function openArchive(task: Task) {
    // An error from an earlier archive belongs to that task, not to this dialog.
    actions.archive.reset();
    setArchiving(task);
  }

  function archive(task: Task) {
    if (archiveSent.current) return;
    archiveSent.current = true;
    actions.archive.mutate(task.id, {
      onSettled: () => {
        archiveSent.current = false;
      },
      onSuccess: (saved) => {
        setArchiving(undefined);
        headingFocus.current = true;
        toast.show(t('parents.tasks.archivedToast'));
        if (saved.occurrencesPending) {
          setSyncPending((current) => [...current, { taskId: task.id, title: task.title }]);
        }
      },
    });
  }

  function retrySync(taskId: string) {
    actions.syncOccurrences.mutate(taskId, {
      onSuccess: () =>
        setSyncPending((current) => current.filter((item) => item.taskId !== taskId)),
    });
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
          onAction={() => retrySync(item.taskId)}
        />
      ))}
      {actions.syncOccurrences.error ? (
        <Banner tone="danger" message={errorMessage(actions.syncOccurrences.error)} />
      ) : null}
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
        onClose={() => setArchiving(undefined)}
        closeLabel={t('common.actions.close')}
        primaryAction={{
          label: t('parents.tasks.archive'),
          variant: 'primary',
          // Busy keeps the focus on the button; the guard in onPress sends nothing on a second press.
          busy: actions.archive.isPending,
          onPress: () => {
            if (archiving) archive(archiving);
          },
        }}
        secondaryAction={{
          label: t('common.actions.cancel'),
          onPress: () => setArchiving(undefined),
        }}
      >
        {actions.archive.error ? (
          <Banner tone="danger" message={errorMessage(actions.archive.error)} />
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
