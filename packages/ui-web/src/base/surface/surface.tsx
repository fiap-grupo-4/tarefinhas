import type { SurfaceProps } from '@app/ui-contracts';
import styles from './surface.module.scss';

export function Surface({ children, padding, elevated = false, testID }: SurfaceProps) {
  return (
    <div
      className={`${styles.surface} ${elevated ? styles.elevated : ''}`}
      style={padding ? { padding: `var(--space-${padding})` } : undefined}
      data-testid={testID}
    >
      {children}
    </div>
  );
}
