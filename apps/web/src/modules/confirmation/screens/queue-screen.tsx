'use client';

import type { ConfirmationQueueItem } from '@app/application';
import { t } from '@app/i18n';
import { Button, EmptyState } from '@app/ui-web';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import {
  errorMessage,
  Failure,
  Loading,
  Page,
  QueryState,
  sharedStyles,
  useSimpleMode,
} from '@/shared';
import { PhotoDialog } from '../components/photo-dialog';
import { QueueRow } from '../components/queue-row';
import styles from '../confirmation.module.css';
import { batchSummary } from '../view-models/queue';
import {
  useApproveOccurrences,
  useConfirmationQueue,
  useReturnOccurrence,
} from '../view-models/use-queue';

export function QueueScreen() {
  const queue = useConfirmationQueue();
  const approve = useApproveOccurrences();
  const returnTask = useReturnOccurrence();
  const simple = useSimpleMode();
  const [selected, setSelected] = useState<string[]>([]);
  const [returning, setReturning] = useState<string>();
  const [photo, setPhoto] = useState<ConfirmationQueueItem>();
  const [outcomes, setOutcomes] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string>();
  const [index, setIndex] = useState(0);
  const noticeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (notice) noticeRef.current?.focus();
  }, [notice]);

  const items = queue.data ?? [];
  const shown = simple ? items.slice(index, index + 1) : items;
  const busy = approve.isPending || returnTask.isPending;

  function approveIds(ids: string[]) {
    setNotice(undefined);
    approve.mutate(ids, {
      onSuccess: (results) => {
        const summary = batchSummary(results);
        const done = [...summary.approved, ...summary.alreadyHandled];
        setSelected((current) => current.filter((id) => !done.includes(id)));
        setOutcomes(
          Object.fromEntries(
            results
              .filter((result) => result.outcome === 'FAILED')
              .map((result) => [result.occurrenceId, t('parents.queue.itemFailed')]),
          ),
        );
        setNotice(noticeFor(ids, items, summary));
      },
    });
  }

  function returnItem(item: ConfirmationQueueItem, message: string) {
    returnTask.mutate(
      { occurrenceId: item.occurrenceId, message },
      {
        onSuccess: () => {
          setReturning(undefined);
          setNotice(t('parents.queue.returnedToast', { name: item.childNickname }));
        },
      },
    );
  }

  const toggle = (id: string) =>
    setSelected((current) =>
      current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id],
    );

  return (
    <Page title={t('parents.titles.queue')}>
      <div className={sharedStyles.stack}>
        <div className={sharedStyles.actions}>
          <p className={sharedStyles.muted}>
            {queue.data ? countNote(items.length) : t('parents.queue.loading')}
          </p>
          {simple || items.length === 0 ? null : (
            <div className={sharedStyles.actions}>
              <Button
                variant="secondary"
                label={t('parents.queue.selectAll')}
                disabled={busy}
                onPress={() => setSelected(items.map((item) => item.occurrenceId))}
              />
              <Button
                label={t('parents.queue.approveSelected', { count: selected.length })}
                disabled={busy || selected.length === 0}
                onPress={() => approveIds(selected)}
              />
            </div>
          )}
        </div>

        <div
          ref={noticeRef}
          tabIndex={-1}
          role="status"
          aria-live="polite"
          className={styles.notice}
        >
          {notice ?? null}
        </div>
        {approve.isError ? <p role="alert">{errorMessage(approve.error)}</p> : null}

        {queue.isPending ? <Loading /> : null}
        {queue.isError ? <Failure cause={queue.error} onRetry={queue.refetch} /> : null}
        {queue.isSuccess && items.length === 0 ? (
          <>
            <EmptyState
              title={t('parents.queue.empty')}
              description={t('parents.queue.emptySubtitle')}
            />
            <Link className={sharedStyles.link} href="/painel">
              {t('parents.queue.backToPanel')}
            </Link>
          </>
        ) : null}

        <ul className={sharedStyles.list}>
          {shown.map((item) => (
            <QueueRow
              key={item.occurrenceId}
              item={item}
              full={!simple}
              selected={selected.includes(item.occurrenceId)}
              returning={returning === item.occurrenceId}
              outcome={outcomes[item.occurrenceId]}
              pending={busy}
              onToggle={() => toggle(item.occurrenceId)}
              onApprove={() => approveIds([item.occurrenceId])}
              onToggleReturn={() =>
                setReturning((current) =>
                  current === item.occurrenceId ? undefined : item.occurrenceId,
                )
              }
              onReturn={(message) => returnItem(item, message)}
              onSeePhoto={() => setPhoto(item)}
              onRetryPhoto={() => void queue.refetch()}
            />
          ))}
        </ul>

        {simple && items.length > 0 ? (
          <div className={sharedStyles.actions}>
            <p role="status" className={sharedStyles.muted}>
              {t('parents.queue.showingOne', { current: index + 1, total: items.length })}
            </p>
            <Button
              variant="secondary"
              label={t('parents.queue.next')}
              disabled={index >= items.length - 1}
              onPress={() => setIndex((current) => current + 1)}
            />
          </div>
        ) : null}
      </div>
      {photo?.evidenceUrl ? (
        <PhotoDialog
          title={photo.title}
          url={photo.evidenceUrl}
          onClose={() => setPhoto(undefined)}
        />
      ) : null}
    </Page>
  );
}

function countNote(count: number) {
  return t('parents.queue.countNote', { count });
}

function noticeFor(
  ids: string[],
  items: ConfirmationQueueItem[],
  summary: ReturnType<typeof batchSummary>,
): string {
  if (ids.length === 1) {
    const item = items.find((entry) => entry.occurrenceId === ids[0]);
    if (summary.alreadyHandled.length === 1) return t('parents.queue.alreadyHandled');
    if (summary.approved.length === 1 && item)
      return t('parents.queue.approvedToast', {
        task: item.title,
        name: item.childNickname,
        points: item.points,
      });
    return t('parents.queue.itemFailed');
  }
  if (summary.failed.length === 0 && summary.alreadyHandled.length === 0) {
    return t('parents.queue.approveSuccessAll');
  }
  return t('parents.queue.batchSummary', {
    approved: summary.approved.length,
    already: summary.alreadyHandled.length,
  });
}
