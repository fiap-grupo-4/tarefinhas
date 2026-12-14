import type { ElementType } from 'react';
import type { TextProps, TextVariant } from '@app/ui-contracts';
import styles from './text.module.scss';

const variantElement: Record<TextVariant, ElementType> = {
  display: 'span',
  title: 'h2',
  subtitle: 'h3',
  body: 'p',
  bodyChild: 'p',
  label: 'span',
  caption: 'span',
};

export function Text({ children, variant = 'body', accessibilityLabel, testID }: TextProps) {
  const Component = variantElement[variant];
  return (
    <Component
      className={`${styles.base} ${styles[variant]}`}
      data-testid={testID}
      aria-label={accessibilityLabel}
    >
      {children}
    </Component>
  );
}
