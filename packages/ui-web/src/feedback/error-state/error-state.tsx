import type { ErrorStateProps } from '@app/ui-contracts';
import { Button } from '../../actions/button/button';
import { Icon } from '../../base/icon/icon';
import styles from './error-state.module.scss';

export function ErrorState({ message, actionLabel, onAction, testID }: ErrorStateProps) {
  return (
    <div className={styles.error} role="alert" data-testid={testID}>
      <span className={styles.icon}>
        <Icon name="circle-alert" />
      </span>
      <div className={styles.content}>
        <p className={styles.message}>{message}</p>
        {actionLabel && onAction ? (
          <Button label={actionLabel} onPress={onAction} variant="secondary" />
        ) : null}
      </div>
    </div>
  );
}
