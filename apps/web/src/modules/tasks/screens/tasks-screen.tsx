'use client';

import type { Task } from '@app/domain';
import { t } from '@app/i18n';
import {
  Banner,
  Button,
  Dialog,
  EmptyState,
  Heading,
  SegmentedControl,
  Surface,
} from '@app/ui-web';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { errorMessage, Page, QueryState, sharedStyles, useToast } from '@/shared';
import { TaskRow } from '../components/task-row';
import styles from '../components/tasks.module.css';
import { useFamilyChildren, useTaskList } from '../view-models/use-task-queries';
import { useTaskActions } from '../view-models/use-task-actions';

const ALL = 'ALL';

interface SyncPending {
  taskId: string;
  title: string;
}

export function TasksScreen() {
  const router = useRouter();
  const toast = useToast();
  const tasks = useTaskList();
  const familyChildren = useFamilyChildren();
  const actions = useTaskActions();
  const [filter, setFilter] = useState(ALL);
  const [archiving, setArchiving] = useState<Task>();
  const [syncPending, setSyncPending] = useState<SyncPending>();

  function archive(task: Task) {
    actions.archive.mutate(task.id, {
      onSuccess: (saved) => {
        setArchiving(undefined);
        toast.show(t('parents.tasks.archivedToast'));
        if (saved.occurrencesPending) setSyncPending({ taskId: task.id, title: task.title });
      },
    });
  }

  function retrySync(taskId: string) {
    actions.syncOccurrences.mutate(taskId, { onSuccess: () => setSyncPending(undefined) });
  }

  return (
    <Page title={t('parents.titles.tasks')}>
      <Surface padding={5}>
        <div className={sharedStyles.stack}>
          <div className={styles.header}>
            <p className={sharedStyles.muted}>{t('parents.tasks.editHint')}</p>
            <Button label={t('parents.tasks.new')} onPress={() => router.push('/tarefas/nova')} />
          </div>
          {syncPending ? (
            <Banner
              tone="warning"
              message={t('parents.tasks.pendingSyncArchive')}
              actionLabel={t('parents.tasks.retrySync')}
              onAction={() => retrySync(syncPending.taskId)}
            />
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
              <QueryState query={familyChildren}>
                {(kids) => {
                  const shownKids = filter === ALL ? kids : kids.filter((kid) => kid.id === filter);
                  return (
                    <>
                      <p className={sharedStyles.muted}>
                        {list.length === 1
                          ? t('parents.tasks.countOne')
                          : t('parents.tasks.countMany', { count: list.length })}
                      </p>
                      <div
                        className={styles.pills}
                        role="group"
                        aria-label={t('parents.tasks.filterLabel')}
                      >
                        {[{ id: ALL, nickname: t('parents.tasks.all') }, ...kids].map((option) => (
                          <button
                            key={option.id}
                            type="button"
                            aria-pressed={filter === option.id}
                            className={`${styles.pill} ${filter === option.id ? styles.pillSelected : ''}`}
                            onClick={() => setFilter(option.id)}
                          >
                            {option.nickname}
                          </button>
                        ))}
                      </div>
                      {shownKids.map((kid) => {
                        const own = list.filter((entry) => entry.childIds.includes(kid.id));
                        if (own.length === 0) return null;
                        return (
                          <section key={kid.id} aria-label={kid.nickname}>
                            <Heading level={2}>{kid.nickname}</Heading>
                            <ul className={sharedStyles.list}>
                              {own.map((entry) => (
                                <TaskRow
                                  key={entry.task.id}
                                  task={entry.task}
                                  onArchive={setArchiving}
                                />
                              ))}
                            </ul>
                          </section>
                        );
                      })}
                    </>
                  );
                }}
              </QueryState>
            )}
          </QueryState>
        </div>
      </Surface>
      <Dialog
        open={archiving !== undefined}
        title={t('parents.tasks.archiveTitle', { title: archiving?.title ?? '' })}
        description={
          actions.archive.error
            ? errorMessage(actions.archive.error)
            : t('parents.tasks.archiveHint')
        }
        onClose={() => setArchiving(undefined)}
        closeLabel={t('common.actions.close')}
        primaryAction={{
          label: t('parents.tasks.archive'),
          variant: 'primary',
          disabled: actions.archive.isPending,
          onPress: () => archiving && !actions.archive.isPending && archive(archiving),
        }}
        secondaryAction={{
          label: t('common.actions.cancel'),
          onPress: () => setArchiving(undefined),
        }}
      />
    </Page>
  );
}
