import { Pressable, Text } from 'react-native';
import { Icon } from '../../base/icon/icon';
import type { HelpButtonProps } from '@app/ui-contracts';
import { useUiTheme } from '../../theme/ui-theme-provider';
import { textStyle } from '../../theme/text-style';
import { createHelpButtonStyles } from './help-button.styles';

export function HelpButton({
  label,
  onPress,
  disabled = false,
  accessibilityHint,
  testID,
}: HelpButtonProps) {
  const theme = useUiTheme();
  const styles = createHelpButtonStyles(theme);

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.base,
        pressed && !disabled ? styles.pressed : undefined,
        disabled ? styles.disabled : undefined,
      ]}
      testID={testID}
    >
      <Icon name="circle-help" size={32} />
      {label ? <Text style={[styles.label, textStyle('bodyChild', theme)]}>{label}</Text> : null}
    </Pressable>
  );
}
