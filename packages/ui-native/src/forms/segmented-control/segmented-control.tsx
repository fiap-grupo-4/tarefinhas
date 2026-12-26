import { Pressable, Text, View } from 'react-native';
import type { SegmentedControlProps } from '@app/ui-contracts';
import { useUiTheme } from '../../theme/ui-theme-provider';
import { textStyle } from '../../theme/text-style';
import { FieldShell } from '../field-shell';
import { createSegmentedControlStyles } from './segmented-control.styles';

export function SegmentedControl<T extends string = string>({
  label,
  value,
  options,
  onValueChange,
  disabled = false,
  error,
  helperText,
  required = false,
  accessibilityHint,
  testID,
}: SegmentedControlProps<T>) {
  const theme = useUiTheme();
  const styles = createSegmentedControlStyles(theme);

  return (
    <FieldShell label={label} error={error} helperText={helperText} required={required}>
      <View
        style={styles.group}
        accessibilityRole="radiogroup"
        accessibilityHint={accessibilityHint}
        testID={testID}
      >
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable
              key={option.value}
              onPress={() => onValueChange(option.value)}
              disabled={disabled}
              accessibilityRole="radio"
              accessibilityLabel={option.label}
              accessibilityState={{ selected, disabled }}
              style={({ pressed }) => [
                styles.option,
                selected ? styles.optionSelected : undefined,
                pressed && !disabled ? styles.pressed : undefined,
                disabled ? styles.disabled : undefined,
              ]}
            >
              <Text
                style={[
                  styles.optionText,
                  textStyle('label', theme, 'bold'),
                  selected ? styles.optionTextSelected : undefined,
                ]}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </FieldShell>
  );
}
