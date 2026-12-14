import type { StackProps } from '@app/ui-contracts';
import styles from './stack.module.scss';

export function Stack({
  children,
  direction = 'vertical',
  gap,
  align = 'stretch',
  justify = 'start',
  testID,
}: StackProps) {
  return (
    <div
      className={styles.stack}
      style={{
        flexDirection: direction === 'vertical' ? 'column' : 'row',
        gap: gap ? `var(--space-${gap})` : undefined,
        alignItems: align,
        justifyContent: justify === 'between' ? 'space-between' : justify,
      }}
      data-testid={testID}
    >
      {children}
    </div>
  );
}
