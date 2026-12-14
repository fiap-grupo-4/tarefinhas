import { useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import type { SelectProps } from '@app/ui-contracts';
import { useUiTheme } from '../../theme/ui-theme-provider';
import { textStyle } from '../../theme/text-style';
import { Icon } from '../../base/icon/icon';
import { FieldShell } from '../field-shell';
import { createSelectStyles } from './select.styles';
import { createControlStyles } from '../control.styles';

export function Select<T extends string = string>({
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
}: SelectProps<T>) {
  const theme = useUiTheme();
  const styles = createSelectStyles(theme);
  const controlStyles = createControlStyles(theme);
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.value === value);

  const pick = (optionValue: T) => {
    onValueChange(optionValue);
    setOpen(false);
  };

  return (
    <FieldShell label={label} error={error} helperText={helperText} required={required}>
      <Pressable
        onPress={() => setOpen(true)}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint={accessibilityHint}
        accessibilityState={{ disabled, expanded: open }}
        style={[
          controlStyles.control,
          styles.control,
          error ? controlStyles.invalid : undefined,
          disabled ? controlStyles.disabled : undefined,
        ]}
        testID={testID}
      >
        <Text
          style={[
            textStyle('body', theme),
            { color: selected ? theme.colors.text.default : theme.colors.text.muted },
          ]}
        >
          {selected?.label ?? ''}
        </Text>
        <Icon name="chevron-down" />
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.scrim} onPress={() => setOpen(false)}>
          <View style={styles.sheet}>
            {options.map((option) => (
              <Pressable
                key={option.value}
                onPress={() => pick(option.value)}
                accessibilityRole="button"
                accessibilityState={{ selected: option.value === value }}
                style={({ pressed }) => [styles.option, pressed ? styles.optionPressed : undefined]}
              >
                <Text style={[textStyle('body', theme), { color: theme.colors.text.default }]}>
                  {option.label}
                </Text>
                {option.value === value ? <Icon name="check" /> : null}
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
    </FieldShell>
  );
}
