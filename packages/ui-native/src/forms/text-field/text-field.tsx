import { TextInput } from 'react-native';
import type { TextFieldProps } from '@app/ui-contracts';
import { useUiTheme } from '../../theme/ui-theme-provider';
import { textStyle } from '../../theme/text-style';
import { FieldShell } from '../field-shell';
import { createControlStyles } from '../control.styles';

const keyboardTypeMap = {
  default: 'default',
  email: 'email-address',
  numeric: 'numeric',
} as const;

export function TextField({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType = 'default',
  secureTextEntry = false,
  disabled = false,
  error,
  helperText,
  required = false,
  accessibilityHint,
  testID,
}: TextFieldProps) {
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
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.colors.text.muted}
        keyboardType={keyboardTypeMap[keyboardType]}
        secureTextEntry={secureTextEntry}
        editable={!disabled}
        accessibilityLabel={label}
        accessibilityHint={accessibilityHint}
        testID={testID}
      />
    </FieldShell>
  );
}
