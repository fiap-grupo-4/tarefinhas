import type { SurfaceProps } from '@app/ui-contracts';
import styles from './surface.module.scss';

export function Surface({
  children,
  padding,
  elevated = false,
  tone = 'card',
  testID,
}: SurfaceProps) {
  const classes = [
    styles.surface,
    elevated ? styles.elevated : '',
    tone === 'card' ? '' : styles[tone],
  ];
  return (
    <div
      className={classes.filter(Boolean).join(' ')}
      style={padding ? { padding: `var(--space-${padding})` } : undefined}
      data-testid={testID}
    >
      {children}
    </div>
  );
}
