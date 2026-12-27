import type { StatProps } from '@app/ui-contracts';
import styles from './stat.module.scss';

export function Stat({
  value,
  label,
  tone = 'card',
  hero = false,
  accessibilityLabel,
  testID,
}: StatProps) {
  const classes = [styles.stat, styles[tone], hero ? styles.hero : ''].filter(Boolean).join(' ');
  return (
    <div className={classes} role="group" aria-label={accessibilityLabel} data-testid={testID}>
      <span className={styles.value}>{value}</span>
      <span className={styles.label}>{label}</span>
    </div>
  );
}
