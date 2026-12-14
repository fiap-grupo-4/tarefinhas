import type { VisualTimerProps } from '@app/ui-contracts';
import styles from './visual-timer.module.scss';

export function VisualTimer({
  totalSeconds,
  remainingSeconds,
  label,
  valueText,
  testID,
}: VisualTimerProps) {
  const clamped = Math.min(Math.max(remainingSeconds, 0), totalSeconds);
  const percent = totalSeconds > 0 ? (clamped / totalSeconds) * 100 : 0;

  return (
    <div className={styles.wrapper} data-testid={testID}>
      <div
        className={styles.track}
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={totalSeconds}
        aria-valuenow={clamped}
        aria-valuetext={valueText}
      >
        <div className={styles.fill} style={{ width: `${percent}%` }} />
      </div>
      <span className={styles.value}>{valueText}</span>
    </div>
  );
}
