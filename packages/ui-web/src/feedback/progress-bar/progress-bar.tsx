import type { ProgressBarProps } from '@app/ui-contracts';
import styles from './progress-bar.module.scss';

export function ProgressBar({ value, max, label, valueText, testID }: ProgressBarProps) {
  const clamped = Math.min(Math.max(value, 0), max);
  const percent = max > 0 ? (clamped / max) * 100 : 0;

  return (
    <div className={styles.wrapper} data-testid={testID}>
      <div
        className={styles.track}
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={clamped}
        aria-valuetext={valueText}
      >
        <div className={styles.fill} style={{ width: `${percent}%` }} />
      </div>
      {valueText ? <span className={styles.valueText}>{valueText}</span> : null}
    </div>
  );
}
