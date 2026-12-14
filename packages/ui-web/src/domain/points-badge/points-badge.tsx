import type { PointsBadgeProps } from '@app/ui-contracts';
import { Icon } from '../../base/icon/icon';
import styles from './points-badge.module.scss';

export function PointsBadge({ points, accessibilityLabel, testID }: PointsBadgeProps) {
  return (
    <span
      className={styles.badge}
      role="img"
      aria-label={accessibilityLabel}
      data-testid={testID}
    >
      <Icon name="star" />
      <span aria-hidden="true">{points}</span>
    </span>
  );
}
