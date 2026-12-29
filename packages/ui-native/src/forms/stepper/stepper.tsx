import { Pressable, Text, View } from 'react-native';
import type { StepperProps } from '@app/ui-contracts';
import { useUiTheme } from '../../theme/ui-theme-provider';
import { textStyle } from '../../theme/text-style';
import { Icon } from '../../base/icon/icon';
import { FieldShell } from '../field-shell';
import { createStepperStyles } from './stepper.styles';

export function Stepper({
  label,
  value,
  min = 0,
  max = 10,
  step = 1,
  onValueChange,
  disabled = false,
  error,
  helperText,
  required = false,
  accessibilityHint,
  testID,
  increaseLabel = `Increase ${label}`,
  decreaseLabel = `Decrease ${label}`,
}: StepperProps) {
  const theme = useUiTheme();
  const styles = createStepperStyles(theme);
  const canDecrease = !disabled && value - step >= min;
  const canIncrease = !disabled && value + step <= max;

  return (
    <FieldShell label={label} error={error} helperText={helperText} required={required}>
      <View style={styles.stepper} testID={testID}>
        <Pressable
          onPress={() => onValueChange(value - step)}
          disabled={!canDecrease}
          accessibilityRole="button"
          accessibilityLabel={decreaseLabel}
          accessibilityState={{ disabled: !canDecrease }}
          style={({ pressed }) => [
            styles.button,
            pressed && canDecrease ? styles.pressed : undefined,
            !canDecrease ? styles.disabled : undefined,
          ]}
        >
          <Icon name="minus" />
        </Pressable>
        <Text
          style={[textStyle('title', theme, 'extrabold'), styles.value]}
          accessibilityLiveRegion="polite"
        >
          {value}
        </Text>
        <Pressable
          onPress={() => onValueChange(value + step)}
          disabled={!canIncrease}
          accessibilityRole="button"
          accessibilityLabel={increaseLabel}
          accessibilityHint={accessibilityHint}
          accessibilityState={{ disabled: !canIncrease }}
          style={({ pressed }) => [
            styles.button,
            pressed && canIncrease ? styles.pressed : undefined,
            !canIncrease ? styles.disabled : undefined,
          ]}
        >
          <Icon name="plus" />
        </Pressable>
      </View>
    </FieldShell>
  );
}
