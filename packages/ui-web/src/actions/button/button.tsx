import type { ButtonProps } from '@app/ui-contracts';
import { Icon } from '../../base/icon/icon';
import styles from './button.module.scss';

type WithoutPress<T> = T extends unknown ? Omit<T, 'onPress'> : never;

/** On the web a button may instead submit the form around it, so that Enter works there. */
export type WebButtonProps =
  | (ButtonProps & { submit?: false })
  | (WithoutPress<ButtonProps> & { submit: true; onPress?: never });

export function Button({
  label,
  accessibilityLabel,
  accessibilityHint,
  onPress,
  variant = 'primary',
  size = 'default',
  iconName,
  loading = false,
  disabled = false,
  testID,
  submit = false,
}: WebButtonProps) {
  return (
    <button
      type={submit ? 'submit' : 'button'}
      className={`${styles.button} ${styles[variant]} ${styles[size]}`}
      onClick={onPress}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      aria-label={accessibilityLabel}
      aria-description={accessibilityHint}
      data-testid={testID}
    >
      {loading ? <span aria-hidden="true" className={styles.spinner} /> : null}
      {!loading && iconName ? <Icon name={iconName} /> : null}
      {label ? <span>{label}</span> : null}
    </button>
  );
}
