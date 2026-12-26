import type { IconButtonProps } from '@app/ui-contracts';
import { Icon } from '../../base/icon/icon';
import styles from './icon-button.module.scss';

export function IconButton({
  accessibilityLabel,
  accessibilityHint,
  iconName,
  onPress,
  variant = 'secondary',
  size = 'default',
  disabled = false,
  testID,
}: IconButtonProps) {
  return (
    <button
      type="button"
      className={`${styles.button} ${styles[variant]} ${styles[size]}`}
      onClick={onPress}
      disabled={disabled}
      aria-label={accessibilityLabel}
      aria-description={accessibilityHint}
      data-testid={testID}
    >
      <Icon name={iconName} />
    </button>
  );
}
