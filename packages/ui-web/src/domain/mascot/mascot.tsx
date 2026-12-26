import { mascotPoses } from '@app/icons';
import type { MascotProps } from '@app/ui-contracts';
import { IllustrationSvg } from '../illustration-svg';
import styles from './mascot.module.scss';

export function Mascot({ pose, size = 120, accessibilityLabel, testID }: MascotProps) {
  return (
    <span
      className={styles.mascot}
      role={accessibilityLabel ? 'img' : undefined}
      aria-label={accessibilityLabel}
      aria-hidden={accessibilityLabel ? undefined : true}
      data-testid={testID}
    >
      <IllustrationSvg art={mascotPoses[pose]} size={size} />
    </span>
  );
}
