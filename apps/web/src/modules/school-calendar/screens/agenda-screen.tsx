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
import {
  errorMessage,
  KeepOnFailure,
  Page,
  QueryState,
  sharedStyles,
  useSimpleMode,
  useToast,
} from '@/shared';
import styles from '../components/agenda.module.css';
import { EventForm } from '../components/event-form';
import { ImportPanel } from '../components/import-panel';
import { KeptTasksNotice } from '../components/kept-tasks-notice';
import { PreparationPanel } from '../components/preparation-panel';
import { WeekAgenda } from '../components/week-agenda';
import { familyToday } from '../dates';
import { useChildren, useDeleteEvent, useSaveEvent } from '../view-models/use-agenda';

const NEW_EVENT = '[data-action="new"] button';
const IMPORT = '[data-action="import"] button';
const rowButton = (event: SchoolEvent, action: 'edit' | 'prepare') =>
  `[data-event="${event.id}"] [data-action="${action}"] button`;

const focusControl = (selector: string) =>
  (
    document.querySelector<HTMLElement>(selector) ??
    // The row may be gone, or in a week still loading.
    document.querySelector<HTMLElement>(NEW_EVENT)
  )?.focus();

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
  const backTo = useRef<string>(null);

  // The week and the other views replace each other, and the focused control goes with what
  // leaves: coming back, it returns to the control that opened the view.
  useEffect(() => {
    if (view.kind === 'week' && backTo.current) focusControl(backTo.current);
  }, [view.kind]);

  const backToWeek = (message?: string, day?: string) => {
    if (day) setWeekStart(startOfWeek(day));
    setView({ kind: 'week' });
    if (message) show(message);
  };

  const save = useSaveEvent((event) => {
    const created = view.kind === 'form' && !view.event;
    backTo.current = NEW_EVENT;
    const offers = created && canGeneratePreparationTasks(event) && event.day >= familyToday();
    if (!offers) {
      if (!created) backTo.current = rowButton(event, 'edit');
      return backToWeek(t('parents.agenda.saved', { name: event.title }), event.day);
    }
    setWeekStart(startOfWeek(event.day));
    setView({ kind: 'prepare', event });
  });
  const remove = useDeleteEvent((event) => {
    setDeleting(undefined);
    focusControl(NEW_EVENT);
    show(t('parents.agenda.deleted', { name: event.title }));
  });

  function openForm(event?: SchoolEvent) {
    backTo.current = event ? rowButton(event, 'edit') : NEW_EVENT;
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
                <span data-action="import">
                  <Button
                    variant="secondary"
                    label={t('parents.agenda.import')}
                    onPress={() => {
                      backTo.current = IMPORT;
                      setView({ kind: 'import' });
                    }}
                  />
                </span>
              )}
              <span data-action="new">
                <Button
                  iconName="plus"
                  label={t('parents.agenda.new')}
                  onPress={() => openForm()}
                />
              </span>
            </div>
          </div>
          <WeekAgenda
            childList={childList}
            weekStart={weekStart}
            onWeekChange={setWeekStart}
            actions={{
              onEdit: openForm,
              onPrepare: (event) => {
                backTo.current = rowButton(event, 'prepare');
                setView({ kind: 'prepare', event });
              },
              onDelete: (event) => {
                remove.reset();
                setDeleting(event);
              },
            }}
          />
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
  if (children.data?.length) {
    return (
      <Page title={t('parents.agenda.title')}>
        <KeepOnFailure failure={children.error} onRetry={children.refetch}>
          <Agenda childList={children.data} />
        </KeepOnFailure>
      </Page>
    );
  }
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
        {() => null}
      </QueryState>
    </Page>
  );
}
