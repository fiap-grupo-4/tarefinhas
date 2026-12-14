import type { TextFieldProps } from '@app/ui-contracts';
import { FieldShell } from '../field-shell';
import styles from '../control.module.scss';

const typeMap = {
  default: 'text',
  email: 'email',
  numeric: 'text',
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
  return (
    <FieldShell label={label} error={error} helperText={helperText} required={required}>
      {({ controlId, describedBy, invalid }) => (
        <input
          id={controlId}
          className={`${styles.control} ${invalid ? styles.invalid : ''}`}
          type={secureTextEntry ? 'password' : typeMap[keyboardType]}
          inputMode={!secureTextEntry && keyboardType === 'numeric' ? 'numeric' : undefined}
          value={value}
          onChange={(event) => onChangeText(event.target.value)}
          placeholder={placeholder}
          disabled={disabled}
          required={required}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          aria-description={accessibilityHint}
          data-testid={testID}
        />
      )}
    </FieldShell>
  );
}
