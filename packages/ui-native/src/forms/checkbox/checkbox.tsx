import { Pressable, Text, View } from 'react-native';
import { Icon as InnerIcon } from '@app/icons/native';
import type { CheckboxProps } from '@app/ui-contracts';
import { useUiTheme } from '../../theme/ui-theme-provider';
import { textStyle } from '../../theme/text-style';
import { createCheckboxStyles } from './checkbox.styles';

export function Checkbox({
  label,
  checked,
  onCheckedChange,
  disabled = false,
  error,
  helperText,
  required = false,
  accessibilityHint,
  testID,
}: CheckboxProps) {
  const theme = useUiTheme();
  const styles = createCheckboxStyles(theme);

  return (
    <View style={styles.field}>
      <Pressable
        onPress={() => onCheckedChange(!checked)}
        disabled={disabled}
        accessibilityRole="checkbox"
        accessibilityState={{ checked, disabled }}
        accessibilityHint={accessibilityHint}
        style={({ pressed }) => [
          styles.row,
          pressed && !disabled ? styles.pressed : undefined,
          disabled ? styles.disabled : undefined,
        ]}
        testID={testID}
      >
        <View style={[styles.box, checked ? styles.boxChecked : undefined]}>
          {checked ? <InnerIcon name="check" color={theme.colors.action.onPrimary} /> : null}
        </View>
        <Text style={[textStyle('body', theme), styles.label]}>
          {label}
          {required ? <Text style={styles.required}> *</Text> : null}
        </Text>
      </Pressable>
      {helperText ? (
        <Text style={[textStyle('caption', theme), styles.helper]}>{helperText}</Text>
      ) : null}
      {error ? (
        <Text
          style={[textStyle('caption', theme, 'semibold'), styles.error]}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
}
