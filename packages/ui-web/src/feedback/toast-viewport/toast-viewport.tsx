import type { ToastViewportProps } from '@app/ui-contracts';
import styles from './toast-viewport.module.scss';

export function ToastViewport({ children, testID }: ToastViewportProps) {
  return (
    <div className={styles.viewport} aria-live="polite" data-testid={testID}>
      {children}
    </div>
  );
}
