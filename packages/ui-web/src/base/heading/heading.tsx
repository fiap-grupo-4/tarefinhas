import type { HeadingProps, TextVariant } from '@app/ui-contracts';
import styles from '../text/text.module.scss';

const levelConfig: Record<number, { element: 'h1' | 'h2' | 'h3'; variant: TextVariant }> = {
  1: { element: 'h1', variant: 'title' },
  2: { element: 'h2', variant: 'subtitle' },
  3: { element: 'h3', variant: 'subtitle' },
};

export function Heading({ children, level = 1, accessibilityLabel, testID }: HeadingProps) {
  const config = levelConfig[level] ?? levelConfig[1]!;
  const Component = config.element;
  return (
    <Component
      className={`${styles.base} ${styles[config.variant]} ${level === 1 ? styles.heading : ''}`}
      data-testid={testID}
      aria-label={accessibilityLabel}
    >
      {children}
    </Component>
  );
}
