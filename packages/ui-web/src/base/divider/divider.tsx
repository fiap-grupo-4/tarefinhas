import type { DividerProps } from '@app/ui-contracts';
import styles from './divider.module.scss';

export function Divider({ orientation = 'horizontal', inset, testID }: DividerProps) {
  return (
    <hr
      className={`${styles.divider} ${styles[orientation]}`}
      style={inset ? { margin: `0 var(--space-${inset})` } : undefined}
      data-testid={testID}
    />
  );
}
