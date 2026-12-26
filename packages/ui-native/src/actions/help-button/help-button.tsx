import { Pressable, Text } from 'react-native';
import { Icon as InnerIcon } from '@app/icons/native';
import type { HelpButtonProps } from '@app/ui-contracts';
import { useUiTheme } from '../../theme/ui-theme-provider';
import { actionWeight, textStyle } from '../../theme/text-style';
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
      <InnerIcon name="circle-help" color={theme.colors.action.onHelp} />
      {label ? (
        <Text style={[textStyle('label', theme, actionWeight(theme)), styles.label]}>{label}</Text>
      ) : null}
    </Pressable>
  );
}
