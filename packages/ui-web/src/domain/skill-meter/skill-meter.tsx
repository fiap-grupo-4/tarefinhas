import type { IconName } from '@app/icons';
import type { SkillMeterProps } from '@app/ui-contracts';
import { Icon } from '../../base/icon/icon';
import { ProgressBar } from '../../feedback/progress-bar/progress-bar';
import styles from './skill-meter.module.scss';

export function SkillMeter({
  name,
  iconName,
  level,
  progress,
  max,
  valueText,
  testID,
}: SkillMeterProps) {
  return (
    <div className={styles.meter} data-testid={testID}>
      <span className={styles.icon}>
        <Icon name={iconName as IconName} />
      </span>
      <div className={styles.content}>
        <div className={styles.header}>
          <span className={styles.name}>{name}</span>
          <span className={styles.level}>{level}</span>
        </div>
        <ProgressBar value={progress} max={max} label={name} valueText={valueText} />
      </div>
    </div>
  );
}
