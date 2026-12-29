import type { ButtonProps } from '@app/ui-contracts';
import { Icon } from '../../base/icon/icon';
import styles from './button.module.scss';

type WithoutPress<T> = T extends unknown ? Omit<T, 'onPress'> : never;

/** On the web a button may instead submit the form around it, so that Enter works there. */
export type WebButtonProps = (
  | (ButtonProps & { submit?: false })
  | (WithoutPress<ButtonProps> & { submit: true; onPress?: never })
) & {
  /** Same as `loading`: the action is running. */
  busy?: boolean;
  /** Waits for another action to finish, without showing itself as the one running. */
  blocked?: boolean;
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
  blocked = false,
  disabled = false,
  testID,
  submit = false,
}: WebButtonProps) {
  // Never the `disabled` attribute while something runs: it drops the focus, and a dialog then
  // loses Escape and its focus trap.
  const running = loading || busy;
  const unavailable = running || blocked;
  return (
    <button
      type={submit ? 'submit' : 'button'}
      className={`${styles.button} ${styles[variant]} ${styles[size]}`}
      // Preventing the default also stops the form, which Enter in a field submits by this button.
      onClick={unavailable ? (event) => event.preventDefault() : onPress}
      disabled={disabled}
      aria-busy={running || undefined}
      aria-disabled={unavailable || undefined}
      aria-label={accessibilityLabel}
      aria-description={accessibilityHint}
      data-testid={testID}
    >
      {running ? <span aria-hidden="true" className={styles.spinner} /> : null}
      {!running && iconName ? <Icon name={iconName} /> : null}
      {label ? <span>{label}</span> : null}
    </button>
  );
}
