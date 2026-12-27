import { timerSlicePath } from '@app/icons';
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
  const fraction = totalSeconds > 0 ? clamped / totalSeconds : 0;

  return (
    <div className={styles.wrapper} data-testid={testID}>
      <div
        className={styles.disc}
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={totalSeconds}
        aria-valuenow={clamped}
        aria-valuetext={valueText}
      >
        <svg viewBox="0 0 96 96" aria-hidden="true" focusable="false">
          <circle cx="48" cy="48" r="44" className={styles.face} />
          <path d={timerSlicePath(fraction)} className={styles.slice} />
          <circle cx="48" cy="48" r="44" className={styles.rim} />
        </svg>
      </div>
      <span className={styles.value}>{valueText}</span>
    </div>
  );
}
