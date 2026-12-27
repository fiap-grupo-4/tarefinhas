import type { TimelinePeriodProps } from '@app/ui-contracts';
import { Icon } from '../../base/icon/icon';
import { periodVisuals } from '../visuals';
import styles from './timeline-period.module.scss';

export function TimelinePeriod({
  period,
  label,
  summaryLabel,
  children,
  testID,
}: TimelinePeriodProps) {
  const visual = periodVisuals[period];

  return (
    <section className={styles.period} data-testid={testID}>
      <header className={styles.header} style={{ background: visual.surfaceVar }}>
        <span className={styles.icon} style={{ color: visual.colorVar }}>
          <Icon name={visual.icon} />
        </span>
        <h2 className={styles.label}>{label}</h2>
        {summaryLabel ? <span className={styles.summary}>{summaryLabel}</span> : null}
      </header>
      {children ? <div className={styles.body}>{children}</div> : null}
    </section>
  );
}
