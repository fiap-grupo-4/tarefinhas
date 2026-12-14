import type { IconName } from '@app/icons';
import type { TaskCardProps } from '@app/ui-contracts';
import { Icon } from '../../base/icon/icon';
import { Button } from '../../actions/button/button';
import { StatusPill } from '../status-pill/status-pill';
import styles from './task-card.module.scss';

export function TaskCard({
  title,
  iconName,
  status,
  statusLabel,
  metaLabel,
  highlighted = false,
  points,
  pointsLabel,
  actionLabel,
  onAction,
  onPress,
  testID,
}: TaskCardProps) {
  const content = (
    <>
      <span className={styles.icon}>
        <Icon name={iconName as IconName} size={32} />
      </span>
      <span className={styles.content}>
        <span className={styles.title}>{title}</span>
        {metaLabel ? <span className={styles.meta}>{metaLabel}</span> : null}
        <span className={styles.badges}>
          <StatusPill status={status} label={statusLabel} />
          {points !== undefined && pointsLabel ? (
            <span className={styles.points}>{pointsLabel}</span>
          ) : null}
        </span>
      </span>
      {actionLabel && onAction ? (
        <span
          className={styles.action}
          onClick={(event) => event.stopPropagation()}
        >
          <Button label={actionLabel} onPress={onAction} variant="secondary" />
        </span>
      ) : null}
    </>
  );

  const className = `${styles.card} ${highlighted ? styles.highlighted : ''}`;

  if (onPress) {
    return (
      <button type="button" className={className} onClick={onPress} data-testid={testID}>
        {content}
      </button>
    );
  }

  return (
    <div className={className} data-testid={testID}>
      {content}
    </div>
  );
}
