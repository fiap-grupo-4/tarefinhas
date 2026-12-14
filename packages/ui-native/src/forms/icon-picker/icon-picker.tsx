import { Pressable, View } from 'react-native';
import type { IconPickerProps } from '@app/ui-contracts';
import { useUiTheme } from '../../theme/ui-theme-provider';
import { Icon } from '../../base/icon/icon';
import { FieldShell } from '../field-shell';
import { createIconPickerStyles } from './icon-picker.styles';

export function IconPicker({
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
}: IconPickerProps) {
  const theme = useUiTheme();
  const styles = createIconPickerStyles(theme);

  return (
    <FieldShell label={label} error={error} helperText={helperText} required={required}>
      <View
        style={styles.group}
        accessibilityRole="radiogroup"
        accessibilityHint={accessibilityHint}
        testID={testID}
      >
        {options.map((iconName) => {
          const selected = iconName === value;
          return (
            <Pressable
              key={iconName}
              onPress={() => onValueChange(iconName)}
              disabled={disabled}
              accessibilityRole="radio"
              accessibilityLabel={iconName}
              accessibilityState={{ selected, disabled }}
              style={({ pressed }) => [
                styles.option,
                selected ? styles.optionSelected : undefined,
                pressed && !disabled ? styles.pressed : undefined,
                disabled ? styles.disabled : undefined,
              ]}
            >
              <Icon name={iconName} size={32} />
            </Pressable>
          );
        })}
      </View>
    </FieldShell>
  );
}
