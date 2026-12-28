'use client';

import { t } from '@app/i18n';
import { Dialog } from '@app/ui-web';
import styles from '../confirmation.module.css';

/** The signed link lasts a few minutes: when it fails, the screen asks for a fresh one. */
export function PhotoDialog({
  title,
  url,
  onClose,
  onExpired,
}: {
  title: string;
  url: string;
  onClose: () => void;
  onExpired: () => void;
}) {
  const label = t('parents.queue.evidenceTitle', { task: title });
  return (
    <Dialog open title={label} onClose={onClose} closeLabel={t('common.actions.close')}>
      {/* The link is a signed storage URL: next/image cannot optimise it. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className={styles.image}
        src={url}
        alt={label}
        referrerPolicy="no-referrer"
        onError={onExpired}
      />
    </Dialog>
  );
}
