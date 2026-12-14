import type { IconName } from '@app/icons';
import type { EmptyStateProps } from '@app/ui-contracts';
import { Icon } from '../../base/icon/icon';
import { Button } from '../../actions/button/button';
import styles from './empty-state.module.scss';

export function EmptyState({
  title,
  description,
  iconName,
  actionLabel,
  onAction,
  testID,
}: EmptyStateProps) {
  return (
    <div className={styles.empty} data-testid={testID}>
      <span className={styles.icon}>
        <Icon name={iconName as IconName} size={64} />
      </span>
      <p className={styles.title}>{title}</p>
      {description ? <p className={styles.description}>{description}</p> : null}
      {actionLabel && onAction ? (
        <Button label={actionLabel} onPress={onAction} variant="secondary" />
      ) : null}
    </div>
  );
}
