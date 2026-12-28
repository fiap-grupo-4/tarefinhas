'use client';

import { t } from '@app/i18n';
import { Button, Dialog } from '@app/ui-web';
import { useEffect, useRef, useState } from 'react';
import styles from '../confirmation.module.css';

/**
 * The signed link lasts a few minutes: when it fails, the dialog asks for a fresh one once.
 * If the fresh link fails too, it stops and offers a manual retry, so a broken file cannot loop.
 */
export function PhotoDialog({
  title,
  url,
  onClose,
  onRefresh,
}: {
  title: string;
  url: string;
  onClose: () => void;
  onRefresh: () => Promise<void>;
}) {
  const [autoRetried, setAutoRetried] = useState(false);
  const [failed, setFailed] = useState(false);
  // A new image element for each attempt: a link that comes back identical still loads, and can fail again.
  const [attempt, setAttempt] = useState(0);
  const alertRef = useRef<HTMLDivElement>(null);
  const focusImageWhenShown = useRef(false);
  const latestTitle = useRef(title);
  const label = t('parents.queue.evidenceTitle', { task: title });

  useEffect(() => {
    latestTitle.current = title;
  }, [title]);

  // The alert takes the focus when it appears, so the focus stays in the dialog and not on the body.
  useEffect(() => {
    if (failed) alertRef.current?.focus();
  }, [failed]);

  async function handleError() {
    if (autoRetried) {
      setFailed(true);
      return;
    }
    setAutoRetried(true);
    const requestedFor = title;
    await onRefresh();
    // The dialog moved to another photo while the link was read: this answer no longer applies.
    if (latestTitle.current !== requestedFor) return;
    setAttempt((count) => count + 1);
  }

  async function tryAgain() {
    // The fresh link is read before the failure is cleared, so the image never loads the old one.
    await onRefresh();
    focusImageWhenShown.current = true;
    setAttempt((count) => count + 1);
    setFailed(false);
  }

  // The image mounts again after the retry: the focus follows it, so it stays inside the dialog.
  function focusImage(node: HTMLImageElement | null) {
    if (node && focusImageWhenShown.current) {
      focusImageWhenShown.current = false;
      node.focus();
    }
  }

  return (
    <Dialog open title={label} onClose={onClose} closeLabel={t('common.actions.close')}>
      {failed ? (
        <div role="alert" tabIndex={-1} ref={alertRef}>
          <p>{t('parents.queue.photoUnavailable')}</p>
          <Button variant="secondary" label={t('common.actions.tryAgain')} onPress={tryAgain} />
        </div>
      ) : (
        // The link is a signed storage URL: next/image cannot optimise it.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={attempt}
          ref={focusImage}
          tabIndex={-1}
          className={styles.image}
          src={url}
          alt={label}
          referrerPolicy="no-referrer"
          onError={handleError}
        />
      )}
    </Dialog>
  );
}
