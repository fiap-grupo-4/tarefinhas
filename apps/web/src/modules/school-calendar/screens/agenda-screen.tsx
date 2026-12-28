'use client';

import {
  canGeneratePreparationTasks,
  startOfWeek,
  type Child,
  type SchoolEvent,
} from '@app/domain';
import { t } from '@app/i18n';
import { Banner, Button, Dialog, EmptyState, Heading, Surface } from '@app/ui-web';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { errorMessage, Page, QueryState, sharedStyles, useSimpleMode, useToast } from '@/shared';
import styles from '../components/agenda.module.css';
import { EventForm } from '../components/event-form';
import { ImportPanel } from '../components/import-panel';
import { KeptTasksNotice } from '../components/kept-tasks-notice';
import { PreparationPanel } from '../components/preparation-panel';
import { WeekAgenda } from '../components/week-agenda';
import { familyToday } from '../dates';
import { useChildren, useDeleteEvent, useSaveEvent } from '../view-models/use-agenda';

type View =
  | { kind: 'week' }
  | { kind: 'form'; event?: SchoolEvent }
  | { kind: 'prepare'; event: SchoolEvent }
  | { kind: 'import' };

function Agenda({ childList }: { childList: Child[] }) {
  const simple = useSimpleMode();
  const { show } = useToast();
  const [view, setView] = useState<View>({ kind: 'week' });
  const [weekStart, setWeekStart] = useState(() => startOfWeek(familyToday()));
  const [deleting, setDeleting] = useState<SchoolEvent>();
  const week = useRef<HTMLDivElement>(null);
  const leftWeek = useRef(false);

  // Whatever replaced the week is gone when it comes back, and so is the focus.
  useEffect(() => {
    if (view.kind !== 'week') leftWeek.current = true;
    else if (leftWeek.current) week.current?.focus();
  }, [view.kind]);

  const backToWeek = (message?: string, day?: string) => {
    if (day) setWeekStart(startOfWeek(day));
    setView({ kind: 'week' });
    if (message) show(message);
  };

  const save = useSaveEvent((event) => {
    const created = view.kind === 'form' && !view.event;
    const offers = created && canGeneratePreparationTasks(event) && event.day >= familyToday();
    if (!offers) {
      return backToWeek(t('parents.agenda.saved', { name: event.title }), event.day);
    }
    setWeekStart(startOfWeek(event.day));
    setView({ kind: 'prepare', event });
  });
  const remove = useDeleteEvent((event) => {
    setDeleting(undefined);
    week.current?.focus();
    show(t('parents.agenda.deleted', { name: event.title }));
  });

  function openForm(event?: SchoolEvent) {
    save.reset();
    setView({ kind: 'form', ...(event ? { event } : {}) });
  }

  return (
    <>
      {view.kind === 'week' ? (
        <>
          <div className={styles.header}>
            {simple ? null : <p className={sharedStyles.muted}>{t('parents.agenda.subtitle')}</p>}
            <div className={sharedStyles.actions}>
              {simple ? null : (
                <Button
                  variant="secondary"
                  label={t('parents.agenda.import')}
                  onPress={() => setView({ kind: 'import' })}
                />
              )}
              <Button iconName="plus" label={t('parents.agenda.new')} onPress={() => openForm()} />
            </div>
          </div>
          <div ref={week} tabIndex={-1}>
            <WeekAgenda
              childList={childList}
              weekStart={weekStart}
              onWeekChange={setWeekStart}
              actions={{
                onEdit: openForm,
                onPrepare: (event) => setView({ kind: 'prepare', event }),
                onDelete: (event) => {
                  remove.reset();
                  setDeleting(event);
                },
              }}
            />
          </div>
        </>
      ) : null}
      {view.kind === 'form' ? (
        <Surface padding={5}>
          <div className={sharedStyles.stack}>
            <Heading level={2}>
              {view.event ? t('parents.agenda.editTitle') : t('parents.agenda.new')}
            </Heading>
            <EventForm
              initial={view.event}
              childList={childList}
              pending={save.isPending}
              failure={save.error}
              onSubmit={(fields) => save.mutateAsync({ ...fields, eventId: view.event?.id })}
              onCancel={() => backToWeek()}
            />
          </div>
        </Surface>
      ) : null}
      {view.kind === 'prepare' ? (
        <PreparationPanel
          event={view.event}
          childName={childList.find((child) => child.id === view.event.childId)?.nickname ?? ''}
          onDone={(message) => backToWeek(message)}
        />
      ) : null}
      {view.kind === 'import' ? (
        <ImportPanel
          childList={childList}
          onImported={backToWeek}
          onCancel={() => backToWeek()}
          onNewEvent={() => openForm()}
        />
      ) : null}
      <Dialog
        open={deleting !== undefined}
        title={t('parents.agenda.deleteTitle', { name: deleting?.title ?? '' })}
        description={t('parents.agenda.deleteDesc')}
        onClose={() => setDeleting(undefined)}
        closeLabel={t('common.actions.close')}
        primaryAction={{
          label: t('parents.agenda.deleteConfirm'),
          variant: 'primary',
          disabled: remove.isPending,
          onPress: () => deleting && !remove.isPending && remove.mutate(deleting),
        }}
        secondaryAction={{
          label: t('common.actions.cancel'),
          onPress: () => setDeleting(undefined),
        }}
      >
        {deleting ? (
          <KeptTasksNotice eventId={deleting.id} message={t('parents.agenda.keptTasksDeleted')} />
        ) : null}
        {remove.error ? <Banner tone="danger" message={errorMessage(remove.error)} /> : null}
      </Dialog>
    </>
  );
}

export function AgendaScreen() {
  const children = useChildren();
  return (
    <Page title={t('parents.agenda.title')}>
      <QueryState
        query={children}
        isEmpty={(list) => list.length === 0}
        empty={
          <>
            <EmptyState title={t('parents.agenda.noChildren')} />
            <Link className={sharedStyles.link} href="/criancas">
              {t('parents.agenda.noChildrenLink')}
            </Link>
          </>
        }
      >
        {(list) => <Agenda childList={list} />}
      </QueryState>
    </Page>
  );
}
