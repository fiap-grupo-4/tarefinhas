import { Pressable, Text, View } from 'react-native';
import type { SwitchProps } from '@app/ui-contracts';
import { useUiTheme } from '../../theme/ui-theme-provider';
import { textStyle } from '../../theme/text-style';
import { createSwitchStyles } from './switch.styles';

export function Switch({
  label,
  value,
  onValueChange,
  disabled = false,
  error,
  helperText,
  required = false,
  accessibilityHint,
  testID,
}: SwitchProps) {
  const theme = useUiTheme();
  const styles = createSwitchStyles(theme);

  return (
    <View style={styles.field}>
      <Pressable
        onPress={() => onValueChange(!value)}
        disabled={disabled}
        accessibilityRole="switch"
        accessibilityState={{ checked: value, disabled }}
        accessibilityHint={accessibilityHint}
        style={({ pressed }) => [
          styles.row,
          pressed && !disabled ? styles.pressed : undefined,
          disabled ? styles.disabled : undefined,
        ]}
        testID={testID}
      >
        <Text style={[textStyle('body', theme), styles.label]}>
          {label}
          {required ? <Text style={styles.required}> *</Text> : null}
        </Text>
        <View style={[styles.track, value ? styles.trackOn : undefined]}>
          <View style={[styles.thumb, value ? styles.thumbOn : undefined]} />
        </View>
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
