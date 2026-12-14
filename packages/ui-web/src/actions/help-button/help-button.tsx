import type { HelpButtonProps } from '@app/ui-contracts';
import { Icon } from '../../base/icon/icon';
import styles from './help-button.module.scss';

export function HelpButton({
  label,
  onPress,
  disabled = false,
  accessibilityHint,
  testID,
}: HelpButtonProps) {
  return (
    <button
      type="button"
      className={styles.button}
      onClick={onPress}
      disabled={disabled}
      aria-description={accessibilityHint}
      data-testid={testID}
    >
      <Icon name="circle-help" size={32} />
      {label ? <span className={styles.label}>{label}</span> : null}
    </button>
  );
}
