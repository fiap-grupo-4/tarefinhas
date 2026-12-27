import { Pressable } from 'react-native';
import { Icon as InnerIcon } from '@app/icons/native';
import type { IconButtonProps } from '@app/ui-contracts';
import { useUiTheme } from '../../theme/ui-theme-provider';
import { createIconButtonStyles } from './icon-button.styles';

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
  const theme = useUiTheme();
  const styles = createIconButtonStyles(theme);
  const iconColor =
    variant === 'primary'
      ? theme.colors.action.onPrimary
      : variant === 'danger'
        ? theme.colors.feedback.danger
        : theme.colors.text.default;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        size !== 'default' ? styles.large : undefined,
        pressed && !disabled ? styles.pressed : undefined,
        disabled ? styles.disabled : undefined,
      ]}
      testID={testID}
    >
      <InnerIcon name={iconName} color={iconColor} />
    </Pressable>
  );
}
