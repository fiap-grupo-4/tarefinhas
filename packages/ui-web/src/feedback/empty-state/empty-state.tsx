import type { IconName } from '@app/icons';
import type { EmptyStateProps } from '@app/ui-contracts';
import { Button } from '../../actions/button/button';
import { Icon } from '../../base/icon/icon';
import { Mascot } from '../../domain/mascot/mascot';
import styles from './empty-state.module.scss';

export function EmptyState({
  title,
  description,
  iconName,
  mascotPose,
  actionLabel,
  onAction,
  testID,
}: EmptyStateProps) {
  return (
    <div className={styles.empty} data-testid={testID}>
      {mascotPose ? <Mascot pose={mascotPose} size={96} /> : null}
      {!mascotPose && iconName ? (
        <span className={styles.icon}>
          <Icon name={iconName as IconName} size={64} />
        </span>
      ) : null}
      <p className={styles.title}>{title}</p>
      {description ? <p className={styles.description}>{description}</p> : null}
      {actionLabel && onAction ? <Button label={actionLabel} onPress={onAction} /> : null}
    </div>
  );
}
