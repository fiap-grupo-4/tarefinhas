'use client';

import { t } from '@app/i18n';
import { Dialog } from '@app/ui-web';
import styles from '../confirmation.module.css';

export function PhotoDialog({
  title,
  url,
  onClose,
}: {
  title: string;
  url: string;
  onClose: () => void;
}) {
  return (
    <Dialog
      open
      title={t('parents.queue.evidenceTitle', { task: title })}
      onClose={onClose}
      closeLabel={t('common.actions.close')}
    >
      {/* The link is a signed storage URL: next/image cannot optimise it. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className={styles.image}
        src={url}
        alt={t('parents.queue.evidenceTitle', { task: title })}
      />
    </Dialog>
  );
}
