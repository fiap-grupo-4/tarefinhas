import { levelIllustrations } from '@app/icons';
import type { LevelBadgeProps } from '@app/ui-contracts';
import { IllustrationSvg } from '../illustration-svg';
import styles from './level-badge.module.scss';

export function LevelBadge({ level, label, testID }: LevelBadgeProps) {
  return (
    <span className={styles.badge} data-testid={testID}>
      <IllustrationSvg art={levelIllustrations[level]} size={48} />
      <span className={styles.label}>{label}</span>
    </span>
  );
}
