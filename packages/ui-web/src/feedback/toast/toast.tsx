import { useEffect } from 'react';
import type { IconName } from '@app/icons';
import type { ToastProps } from '@app/ui-contracts';
import { Icon } from '../../base/icon/icon';
import { Button } from '../../actions/button/button';
import { toneColorVar, toneIcons, toneSurfaceVar } from '../tone';
import styles from './toast.module.scss';

export function Toast({
  message,
  tone,
  iconName,
  actionLabel,
  onAction,
  onDismiss,
  durationMs,
  testID,
}: ToastProps) {
  useEffect(() => {
    if (!durationMs || !onDismiss) {
      return;
    }
    const timeout = setTimeout(onDismiss, durationMs);
    return () => clearTimeout(timeout);
  }, [durationMs, onDismiss]);

  return (
    <div
      className={styles.toast}
      style={{ borderColor: toneColorVar[tone], background: toneSurfaceVar[tone] }}
      role={tone === 'danger' ? 'alert' : 'status'}
      aria-live={tone === 'danger' ? 'assertive' : 'polite'}
      data-testid={testID}
    >
      <span className={styles.icon} style={{ color: toneColorVar[tone] }}>
        <Icon name={(iconName as IconName | undefined) ?? toneIcons[tone]} />
      </span>
      <p className={styles.message}>{message}</p>
      {actionLabel && onAction ? (
        <Button label={actionLabel} onPress={onAction} variant="quiet" />
      ) : null}
    </div>
  );
}
