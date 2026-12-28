'use client';

import type { ConfirmationQueueItem } from '@app/application';
import { iconNames, type IconName } from '@app/icons';
import { t } from '@app/i18n';
import { Button, Icon, PointsBadge, Surface } from '@app/ui-web';
import { useEffect, useRef } from 'react';
import { sharedStyles } from '@/shared';
import { taskIconName } from '../view-models/queue';
import styles from '../confirmation.module.css';
import { ReturnForm } from './return-form';

export interface QueueRowProps {
  item: ConfirmationQueueItem;
  full: boolean;
  selected: boolean;
  returning: boolean;
  /** This row's own approval is running: only its button shows the spinner. */
  approving: boolean;
  /** The result of the last batch this row was part of. */
  outcome?: string | undefined;
  /** The last action on this row failed; the message stays here until the next try. */
  error?: string | undefined;
  pending: boolean;
  onToggle: () => void;
  onApprove: () => void;
  onToggleReturn: () => void;
  onReturn: (message: string) => void;
  onSeePhoto: () => void;
  onRetryPhoto: () => void;
}

export function QueueRow(props: QueueRowProps) {
  const { item, full, selected, returning, approving, outcome, error, pending } = props;
  const name = item.childNickname;
  const label = { task: item.title, kid: name };
  const icon = taskIconName(item.icon, iconNames) as IconName;
  const hasPhoto = Boolean(item.evidenceUrl) || item.evidenceUnavailable === true;
  const errorRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (error) errorRef.current?.focus();
  }, [error]);

  return (
    <li>
      <Surface padding={4}>
        <div className={styles.row}>
          {full ? (
            <span className={styles.check}>
              <input
                type="checkbox"
                checked={selected}
                onChange={props.onToggle}
                className={styles.checkInput}
                aria-label={t('parents.queue.selectItem', label)}
              />
            </span>
          ) : null}
          <span className={styles.tile} aria-hidden="true">
            <Icon name={icon} size={32} />
          </span>
          <div className={styles.text}>
            <strong>{item.title}</strong>
            <span className={sharedStyles.muted}>{name}</span>
          </div>
          <PointsBadge
            points={item.points}
            accessibilityLabel={t('parents.queue.points', { points: item.points })}
          />
          <div className={styles.actions}>
            <Button
              variant="secondary"
              label={t('parents.queue.return')}
              accessibilityLabel={t('parents.queue.returnItem', label)}
              disabled={pending}
              onPress={props.onToggleReturn}
            />
            <Button
              label={t('parents.queue.approve')}
              accessibilityLabel={t('parents.queue.approveItem', label)}
              loading={approving}
              disabled={pending}
              onPress={props.onApprove}
            />
          </div>
        </div>
        {hasPhoto ? (
          <div className={styles.photo}>
            <span>{t('parents.queue.evidenceSent')}</span>
            {item.evidenceUrl ? (
              <Button
                variant="quiet"
                label={t('parents.queue.seePhoto')}
                accessibilityLabel={t('parents.queue.seePhotoOf', label)}
                onPress={props.onSeePhoto}
              />
            ) : (
              <>
                <span>{t('parents.queue.evidenceUnavailable')}</span>
                <Button
                  variant="quiet"
                  label={t('common.actions.tryAgain')}
                  accessibilityLabel={t('parents.queue.tryPhotoAgainOf', label)}
                  onPress={props.onRetryPhoto}
                />
              </>
            )}
          </div>
        ) : null}
        {outcome ? <p role="status">{outcome}</p> : null}
        {error ? (
          <p role="alert" tabIndex={-1} ref={errorRef} className={styles.rowError}>
            {error}
          </p>
        ) : null}
        {returning ? (
          <ReturnForm pending={pending} onSubmit={props.onReturn} onCancel={props.onToggleReturn} />
        ) : null}
      </Surface>
    </li>
  );
}
