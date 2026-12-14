import { ActivityIndicator, Pressable, Text } from 'react-native';
import { Icon as InnerIcon } from '@app/icons/native';
import type { ButtonProps } from '@app/ui-contracts';
import { useUiTheme } from '../../theme/ui-theme-provider';
import { textStyle } from '../../theme/text-style';
import { createButtonStyles } from './button.styles';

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
  const theme = useUiTheme();
  const styles = createButtonStyles(theme);
  const isDisabled = disabled || loading;
  const contentColor =
    variant === 'primary'
      ? theme.colors.action.onPrimary
      : variant === 'danger'
        ? theme.colors.action.onDanger
        : theme.colors.text.default;
  const textVariant = size === 'child' ? 'bodyChild' : 'label';

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        size !== 'default' ? styles[size] : undefined,
        pressed && !isDisabled ? styles.pressed : undefined,
        isDisabled ? styles.disabled : undefined,
      ]}
      testID={testID}
    >
      {loading ? <ActivityIndicator color={contentColor} /> : null}
      {!loading && iconName ? <InnerIcon name={iconName} color={contentColor} /> : null}
      {label ? (
        <Text style={[textStyle(textVariant, theme), { color: contentColor }]}>{label}</Text>
      ) : null}
    </Pressable>
  );
}
