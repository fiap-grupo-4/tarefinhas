import type { ListenButtonProps } from '@app/ui-contracts';
import { Icon } from '../../base/icon/icon';
import styles from './listen-button.module.scss';

export function ListenButton({
  accessibilityLabel,
  accessibilityHint,
  onPress,
  disabled = false,
  testID,
}: ListenButtonProps) {
  return (
    <button
      type="button"
      className={styles.button}
      onClick={onPress}
      disabled={disabled}
      aria-label={accessibilityLabel}
      aria-description={accessibilityHint}
      data-testid={testID}
    >
      <Icon name="volume-2" />
    </button>
  );
}
