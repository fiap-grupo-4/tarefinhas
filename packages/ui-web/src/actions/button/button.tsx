import type { ButtonProps } from '@app/ui-contracts';
import { Icon } from '../../base/icon/icon';
import styles from './button.module.scss';

type WithoutPress<T> = T extends unknown ? Omit<T, 'onPress'> : never;

/** On the web a button may instead submit the form around it, so that Enter works there. */
export type WebButtonProps = (
  | (ButtonProps & { submit?: false })
  | (WithoutPress<ButtonProps> & { submit: true; onPress?: never })
) & {
  /** Shows the action running without disabling, which would drop the focus. */
  busy?: boolean;
};

export function Button({
  label,
  accessibilityLabel,
  accessibilityHint,
  onPress,
  variant = 'primary',
  size = 'default',
  iconName,
  loading = false,
  busy = false,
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
      aria-busy={loading || busy || undefined}
      aria-disabled={busy || undefined}
      aria-label={accessibilityLabel}
      aria-description={accessibilityHint}
      data-testid={testID}
    >
      {loading || busy ? <span aria-hidden="true" className={styles.spinner} /> : null}
      {!loading && !busy && iconName ? <Icon name={iconName} /> : null}
      {label ? <span>{label}</span> : null}
    </button>
  );
}
