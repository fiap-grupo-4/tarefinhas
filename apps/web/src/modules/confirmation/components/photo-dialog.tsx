'use client';

import { t } from '@app/i18n';
import { Button, Dialog } from '@app/ui-web';
import { useState } from 'react';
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
  const label = t('parents.queue.evidenceTitle', { task: title });

  function handleError() {
    if (autoRetried) {
      setFailed(true);
      return;
    }
    setAutoRetried(true);
    void onRefresh();
  }

  function tryAgain() {
    setFailed(false);
    void onRefresh();
  }

  return (
    <Dialog open title={label} onClose={onClose} closeLabel={t('common.actions.close')}>
      {failed ? (
        <div role="alert">
          <p>{t('parents.queue.photoUnavailable')}</p>
          <Button variant="secondary" label={t('common.actions.tryAgain')} onPress={tryAgain} />
        </div>
      ) : (
        // The link is a signed storage URL: next/image cannot optimise it.
        // eslint-disable-next-line @next/next/no-img-element
        <img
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
