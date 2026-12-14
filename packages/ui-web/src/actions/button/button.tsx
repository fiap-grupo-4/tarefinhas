import type { ButtonProps } from '@app/ui-contracts';
import { Icon } from '../../base/icon/icon';
import styles from './button.module.scss';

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
}: ButtonProps) {
  return (
    <button
      type="button"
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
