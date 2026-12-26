import type { IconName } from '@app/icons';
import type { BannerProps } from '@app/ui-contracts';
import { Icon } from '../../base/icon/icon';
import { Button } from '../../actions/button/button';
import { toneColorVar, toneIcons, toneSurfaceVar } from '../tone';
import styles from './banner.module.scss';

export function Banner({
  title,
  message,
  tone,
  iconName,
  actionLabel,
  onAction,
  testID,
}: BannerProps) {
  return (
    <div
      className={styles.banner}
      style={{ borderColor: toneColorVar[tone], background: toneSurfaceVar[tone] }}
      role={tone === 'danger' || tone === 'warning' ? 'alert' : 'status'}
      data-testid={testID}
    >
      <span className={styles.icon} style={{ color: toneColorVar[tone] }}>
        <Icon name={(iconName as IconName | undefined) ?? toneIcons[tone]} />
      </span>
      <div className={styles.content}>
        {title ? <p className={styles.title}>{title}</p> : null}
        <p className={styles.message}>{message}</p>
      </div>
      {actionLabel && onAction ? (
        <Button label={actionLabel} onPress={onAction} variant="secondary" />
      ) : null}
    </div>
  );
}
