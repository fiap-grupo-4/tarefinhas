import { TextInput } from 'react-native';
import type { TimeFieldProps } from '@app/ui-contracts';
import { useUiTheme } from '../../theme/ui-theme-provider';
import { textStyle } from '../../theme/text-style';
import { FieldShell } from '../field-shell';
import { createControlStyles } from '../control.styles';

function formatTime(input: string): string {
  const digits = input.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) {
    return digits;
  }
  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
}

export function TimeField({
  label,
  value,
  onValueChange,
  disabled = false,
  error,
  helperText,
  required = false,
  accessibilityHint,
  testID,
}: TimeFieldProps) {
  const theme = useUiTheme();
  const styles = createControlStyles(theme);

  return (
    <FieldShell label={label} error={error} helperText={helperText} required={required}>
      <TextInput
        style={[
          styles.control,
          textStyle('body', theme),
          { color: theme.colors.text.default },
          error ? styles.invalid : undefined,
          disabled ? styles.disabled : undefined,
        ]}
        value={value ?? ''}
        onChangeText={(text) => onValueChange(formatTime(text))}
        placeholder="HH:MM"
        placeholderTextColor={theme.colors.text.muted}
        keyboardType="number-pad"
        maxLength={5}
        editable={!disabled}
        accessibilityLabel={label}
        accessibilityHint={accessibilityHint}
        testID={testID}
      />
    </FieldShell>
  );
}
