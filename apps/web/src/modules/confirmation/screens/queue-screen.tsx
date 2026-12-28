'use client';

import type { ConfirmationQueueItem } from '@app/application';
import { t } from '@app/i18n';
import { Button, EmptyState } from '@app/ui-web';
import Link from 'next/link';
import { onlineManager } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import {
  errorMessage,
  failureCode,
  Failure,
  isUnknownOutcome,
  Loading,
  Page,
  QueryState,
  sharedStyles,
  useRecoverFocus,
  useSimpleMode,
} from '@/shared';
import { PhotoDialog } from '../components/photo-dialog';
import { QueueRow } from '../components/queue-row';
import styles from '../confirmation.module.css';
import { batchSummary } from '../view-models/queue';
import {
  useApproveOccurrences,
  useConfirmationQueue,
  useRereadQueue,
  queueRefKey,
  useReturnOccurrence,
  type QueueRef,
} from '../view-models/use-queue';

/** A notice is announced and focused each time it is set, even when its text repeats. */
interface Notice {
  text: string;
  warning: boolean;
}

export function QueueScreen() {
  const queue = useConfirmationQueue();
  const reread = useRereadQueue();
  const approve = useApproveOccurrences();
  const returnTask = useReturnOccurrence();
  const simple = useSimpleMode();
  const [selected, setSelected] = useState<string[]>([]);
  const [returning, setReturning] = useState<string>();
  const [photoId, setPhotoId] = useState<string>();
  const [outcomes, setOutcomes] = useState<Record<string, string>>({});
  const [rowErrors, setRowErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<Notice>();
  // Set from the press until the message of a failure is shown: the mutation ends before its reread does.
  const [settling, setSettling] = useState(false);
  const [index, setIndex] = useState(0);
  const noticeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (notice) noticeRef.current?.focus();
  }, [notice]);

  const items = queue.data ?? [];
  // Selection is keyed by submission: an item that left and came back is not selected again.
  const selectedItems = items.filter((item) => selected.includes(queueRefKey(refOf(item))));

  const current = Math.min(index, Math.max(items.length - 1, 0));
  const shown = simple ? items.slice(current, current + 1) : items;
  const busy = approve.isPending || returnTask.isPending || settling;
  const navRef = useRef<HTMLDivElement>(null);
  const markNavPress = useRecoverFocus(navRef, current);
  const photo = items.find((item) => item.occurrenceId === photoId);
  // A photo whose row left the queue closes for good, so it does not reopen when the row comes back.
  if (queue.isSuccess && photoId && !photo) setPhotoId(undefined);

  /** A failed row that left the queue cannot show its error, so the queue is read again to find out. */
  async function leftTheQueue(occurrenceId: string) {
    // Offline the queue cannot be read: the row keeps its error at once, without waiting for a connection.
    if (!onlineManager.isOnline()) return false;
    const fresh = await reread();
    return fresh !== undefined && !fresh.some((item) => item.occurrenceId === occurrenceId);
  }

  /** Asks for a fresh photo link; the photo closes when the item has no evidence any more. */
  async function refreshPhoto() {
    const fresh = await queue.refetch();
    const stillHasPhoto = fresh.data?.some(
      (item) => item.occurrenceId === photoId && item.evidenceUrl,
    );
    if (!stillHasPhoto) setPhotoId(undefined);
  }

  function approveRefs(refs: QueueRef[]) {
    if (busy) return;
    setNotice(undefined);
    setRowErrors({});
    setOutcomes({});
    setSettling(true);
    approve.mutate(refs, {
      onSuccess: (results) => {
        setSettling(false);
        const summary = batchSummary(results);
        // An item the server did not answer for failed too: it must not vanish without a word.
        const answered = new Set(results.map((result) => result.occurrenceId));
        const failed = [
          ...summary.failed,
          ...refs.map((ref) => ref.occurrenceId).filter((id) => !answered.has(id)),
        ];
        const done = [...summary.approved, ...summary.alreadyHandled];
        setSelected((list) =>
          list.filter(
            (key) =>
              !refs.some((ref) => queueRefKey(ref) === key && done.includes(ref.occurrenceId)),
          ),
        );
        setOutcomes(Object.fromEntries(failed.map((id) => [id, t('parents.queue.itemFailed')])));
        if (refs.length === 1 && failed.length === 1) {
          setRowErrors({ [refs[0]!.occurrenceId]: t('parents.queue.itemFailed') });
          return;
        }
        setRowErrors({});
        setNotice(singleNoticeFor(refs, items, summary) ?? noticeFor(results, items, failed));
      },
      onError: async (cause) => {
        try {
          if (refs.length === 1) {
            const occurrenceId = refs[0]!.occurrenceId;
            const refusal = refusalNotice('approve', failureCode(cause), items, occurrenceId);
            if (refusal) {
              setNotice(refusal);
              return;
            }
            if (await leftTheQueue(occurrenceId)) {
              setNotice(leftQueueNotice(cause, items, occurrenceId));
              return;
            }
            setRowErrors({ [occurrenceId]: errorMessage(cause) });
          } else {
            setNotice({ text: errorMessage(cause), warning: true });
          }
        } finally {
          setSettling(false);
        }
      },
    });
  }

  function returnItem(item: ConfirmationQueueItem, message: string) {
    if (busy) return;
    setNotice(undefined);
    setRowErrors({});
    setSettling(true);
    returnTask.mutate(
      { occurrenceId: item.occurrenceId, submittedAt: item.submittedAt, message },
      {
        onSuccess: () => {
          setSettling(false);
          setReturning(undefined);
          setSelected((list) => list.filter((key) => key !== queueRefKey(refOf(item))));
          setNotice({
            text: t('parents.queue.returnedToast', { name: item.childNickname }),
            warning: false,
          });
        },
        onError: async (cause) => {
          try {
            const refusal = refusalNotice('return', failureCode(cause), items, item.occurrenceId);
            if (refusal) {
              setReturning(undefined);
              setRowErrors({});
              setNotice(refusal);
              return;
            }
            if (await leftTheQueue(item.occurrenceId)) {
              setReturning(undefined);
              setRowErrors({});
              setNotice(leftQueueNotice(cause, items, item.occurrenceId));
              return;
            }
            setRowErrors({ [item.occurrenceId]: errorMessage(cause) });
          } finally {
            setSettling(false);
          }
        },
      },
    );
  }

  const selectedRefs = selectedItems.map(refOf);

  const toggle = (item: ConfirmationQueueItem) => {
    const key = queueRefKey(refOf(item));
    if (selected.includes(key)) {
      setSelected((list) => list.filter((entry) => entry !== key));
    } else if (selectedItems.length < BATCH_LIMIT) {
      setSelected((list) => [...list, key]);
    }
  };

  return (
    <Page title={t('parents.titles.queue')}>
      <div className={sharedStyles.stack}>
        <div className={styles.header}>
          <p className={sharedStyles.muted}>
            {queue.data ? countNote(items.length) : t('parents.queue.loading')}
          </p>
          {!simple && items.length > BATCH_LIMIT ? (
            <p className={sharedStyles.muted} aria-live="polite">
              {selectedItems.length >= BATCH_LIMIT
                ? t('parents.queue.batchLimitReached', { count: BATCH_LIMIT })
                : t('parents.queue.batchLimit', { count: BATCH_LIMIT })}
            </p>
          ) : null}
          {simple || items.length === 0 ? null : (
            <div className={sharedStyles.actions}>
              <Button
                variant="secondary"
                label={t('parents.queue.selectAll')}
                onPress={() =>
                  setSelected(items.slice(0, BATCH_LIMIT).map((item) => queueRefKey(refOf(item))))
                }
              />
              <Button
                label={t('parents.queue.approveSelected', { count: selectedRefs.length })}
                busy={busy}
                disabled={selectedRefs.length === 0}
                onPress={() => approveRefs(selectedRefs)}
              />
            </div>
          )}
        </div>

        <div
          ref={noticeRef}
          tabIndex={-1}
          role="status"
          aria-live="polite"
          className={notice ? (notice.warning ? styles.noticeWarning : styles.notice) : undefined}
        >
          {notice?.text ?? null}
        </div>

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
              selected={selected.includes(queueRefKey(refOf(item)))}
              returning={returning === item.occurrenceId}
              outcome={outcomes[item.occurrenceId]}
              error={rowErrors[item.occurrenceId]}
              pending={busy}
              onToggle={() => toggle(item)}
              onApprove={() => approveRefs([refOf(item)])}
              onToggleReturn={() =>
                setReturning((list) => (list === item.occurrenceId ? undefined : item.occurrenceId))
              }
              onReturn={(message) => returnItem(item, message)}
              onSeePhoto={() => setPhotoId(item.occurrenceId)}
              onRetryPhoto={() => void queue.refetch()}
            />
          ))}
        </ul>

        {simple && items.length > 0 ? (
          <div ref={navRef} className={sharedStyles.actions}>
            <Button
              variant="secondary"
              label={t('parents.queue.previous')}
              disabled={current === 0}
              onPress={() => {
                markNavPress();
                setIndex(current - 1);
              }}
            />
            <p role="status" className={sharedStyles.muted}>
              {t('parents.queue.showingOne', { current: current + 1, total: items.length })}
            </p>
            <Button
              variant="secondary"
              label={t('parents.queue.next')}
              disabled={current >= items.length - 1}
              onPress={() => {
                markNavPress();
                setIndex(current + 1);
              }}
            />
          </div>
        ) : null}
      </div>
      {photo?.evidenceUrl ? (
        <PhotoDialog
          key={photo.occurrenceId}
          title={photo.title}
          url={photo.evidenceUrl}
          onClose={() => setPhotoId(undefined)}
          onRefresh={refreshPhoto}
        />
      ) : null}
    </Page>
  );
}

function refOf(item: ConfirmationQueueItem): QueueRef {
  return { occurrenceId: item.occurrenceId, submittedAt: item.submittedAt };
}

/** The API refuses a batch with more items than this. */
const BATCH_LIMIT = 100;

function countNote(count: number) {
  return count === 1 ? t('parents.queue.countNoteOne') : t('parents.queue.countNote', { count });
}

/**
 * The server refused because the task already has another decision: the notice says so, since the
 * row may have left the queue by the time the answer arrives.
 */
function refusalNotice(
  action: 'approve' | 'return',
  code: string | undefined,
  items: ConfirmationQueueItem[],
  occurrenceId: string,
): Notice | undefined {
  const title = items.find((entry) => entry.occurrenceId === occurrenceId)?.title ?? '';
  if (action === 'return' && code === 'OCCURRENCE_ALREADY_APPROVED') {
    return { text: t('parents.queue.returnedAfterApproved', { task: title }), warning: true };
  }
  if (action === 'return' && code === 'INVALID_TRANSITION') {
    return { text: t('parents.queue.returnedAfterDecided', { task: title }), warning: true };
  }
  if (action === 'approve' && code === 'INVALID_TRANSITION') {
    return { text: t('parents.queue.approvedAfterReturned', { task: title }), warning: true };
  }
  return undefined;
}

/** One item gets its own sentence: the task, the child and the points it earned. */
function singleNoticeFor(
  refs: QueueRef[],
  items: ConfirmationQueueItem[],
  summary: ReturnType<typeof batchSummary>,
): Notice | undefined {
  if (refs.length !== 1) return undefined;
  const item = items.find((entry) => entry.occurrenceId === refs[0]!.occurrenceId);
  if (summary.alreadyHandled.length === 1)
    return { text: t('parents.queue.alreadyHandled'), warning: false };
  if (summary.approved.length === 1 && item) {
    const toast = { task: item.title, name: item.childNickname };
    return {
      text:
        item.points === 1
          ? t('parents.queue.approvedToastOne', toast)
          : t('parents.queue.approvedToast', { ...toast, points: item.points }),
      warning: false,
    };
  }
  return undefined;
}

const LEFT_QUEUE_CODES = new Set([
  'INVALID_TRANSITION',
  'OCCURRENCE_ALREADY_APPROVED',
  'NOT_FOUND',
]);

/** A failure of a row that left the queue: the notice names it, and says so when the outcome is unknown. */
function leftQueueNotice(
  cause: unknown,
  items: ConfirmationQueueItem[],
  occurrenceId: string,
): Notice {
  const task = items.find((entry) => entry.occurrenceId === occurrenceId)?.title ?? '';
  // A server failure may come after the decision was saved, so it is never reported as not applied.
  if (isUnknownOutcome(cause) || failureCode(cause) === 'INTERNAL_ERROR') {
    return { text: t('parents.queue.leftQueueUnknown', { task }), warning: true };
  }
  if (failureCode(cause) === 'NOT_FOUND') {
    return { text: t('parents.queue.leftQueueRemoved', { task }), warning: true };
  }
  return { text: t('parents.queue.leftQueueRefused', { task }), warning: true };
}

/** The result of a batch in words: what went through, what was already done, and which tasks failed. */
function noticeFor(
  results: Parameters<typeof batchSummary>[0],
  items: ConfirmationQueueItem[],
  failedIds: string[],
): Notice {
  const summary = batchSummary(results);
  const parts: string[] = [];
  if (summary.approved.length > 0) {
    parts.push(
      summary.approved.length === 1
        ? t('parents.queue.approvedOne')
        : t('parents.queue.approvedMany', { count: summary.approved.length }),
    );
  }
  if (summary.alreadyHandled.length > 0) {
    parts.push(
      summary.alreadyHandled.length === 1
        ? t('parents.queue.alreadyOne')
        : t('parents.queue.alreadyMany', { count: summary.alreadyHandled.length }),
    );
  }
  // The refetch removes a failed item only if the server approved it, so the names come from the list shown before.
  const namesOf = (ids: string[]) =>
    ids
      .map((id) => {
        const item = items.find((entry) => entry.occurrenceId === id);
        return item ? `${item.title} (${item.childNickname})` : id;
      })
      .join(', ');
  // A task refused because another guardian already decided it has left the queue: retrying it makes no sense.
  const leftIds = results
    .filter((result) => result.outcome === 'FAILED' && LEFT_QUEUE_CODES.has(result.errorCode ?? ''))
    .map((result) => result.occurrenceId);
  const stillWaitingIds = failedIds.filter((id) => !leftIds.includes(id));
  if (leftIds.length > 0) {
    parts.push(t('parents.queue.batchLeftQueue', { tasks: namesOf(leftIds) }));
  }
  if (stillWaitingIds.length > 0) {
    parts.push(t('parents.queue.batchFailed', { tasks: namesOf(stillWaitingIds) }));
  }
  return { text: parts.join(' '), warning: failedIds.length > 0 };
}
