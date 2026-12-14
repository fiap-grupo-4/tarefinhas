import type { StatusPillProps } from '@app/ui-contracts';
import { Icon } from '../../base/icon/icon';
import { statusVisuals } from '../visuals';
import styles from './status-pill.module.scss';

export function StatusPill({ status, label, testID }: StatusPillProps) {
  const visual = statusVisuals[status];

  return (
    <span
      className={styles.pill}
      style={{ color: visual.colorVar, borderColor: visual.colorVar }}
      data-testid={testID}
    >
      <Icon name={visual.icon} />
      <span>{label}</span>
    </span>
  );
}
