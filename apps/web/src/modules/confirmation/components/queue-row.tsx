'use client';

import type { ConfirmationQueueItem } from '@app/application';
import { t } from '@app/i18n';
import { Button, Icon, PointsBadge, Surface } from '@app/ui-web';
import { iconNames, type IconName } from '@app/icons';
import { sharedStyles } from '@/shared';
import { taskIconName } from '../view-models/queue';
import { ReturnForm } from './return-form';
import styles from '../confirmation.module.css';

export interface QueueRowProps {
  item: ConfirmationQueueItem;
  full: boolean;
  selected: boolean;
  returning: boolean;
  outcome?: string | undefined;
  pending: boolean;
  onToggle: () => void;
  onApprove: () => void;
  onToggleReturn: () => void;
  onReturn: (message: string) => void;
  onSeePhoto: () => void;
  onRetryPhoto: () => void;
}

export function QueueRow(props: QueueRowProps) {
  const { item, full, selected, returning, outcome, pending } = props;
  const name = item.childNickname;
  const icon = taskIconName(item.icon, iconNames) as IconName;
  const hasPhoto = Boolean(item.evidenceUrl) || item.evidenceUnavailable === true;
  return (
    <li>
      <Surface padding={4}>
        <div className={styles.row}>
          {full ? (
            <label className={styles.check}>
              <input
                type="checkbox"
                checked={selected}
                onChange={props.onToggle}
                className={styles.checkInput}
              />
              <span className={sharedStyles.srOnly}>
                {t('parents.queue.selectItem', { task: item.title, kid: name })}
              </span>
            </label>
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
              accessibilityLabel={t('parents.queue.returnItem', { task: item.title, kid: name })}
              disabled={pending}
              onPress={props.onToggleReturn}
            />
            <Button
              label={t('parents.queue.approve')}
              accessibilityLabel={t('parents.queue.approveItem', { task: item.title, kid: name })}
              loading={pending && selected}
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
                accessibilityLabel={t('parents.queue.seePhoto')}
                onPress={props.onSeePhoto}
              />
            ) : (
              <>
                <span>{t('parents.queue.evidenceUnavailable')}</span>
                <Button
                  variant="quiet"
                  label={t('common.actions.tryAgain')}
                  onPress={props.onRetryPhoto}
                />
              </>
            )}
          </div>
        ) : null}
        {outcome ? <p role="status">{outcome}</p> : null}
        {returning ? (
          <ReturnForm pending={pending} onSubmit={props.onReturn} onCancel={props.onToggleReturn} />
        ) : null}
      </Surface>
    </li>
  );
}
