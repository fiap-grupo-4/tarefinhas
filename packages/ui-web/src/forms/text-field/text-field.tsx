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
  requiredMark,
  accessibilityHint,
  testID,
  autoComplete,
}: TextFieldProps & { autoComplete?: string; requiredMark?: string }) {
  return (
    <FieldShell
      label={label}
      error={error}
      helperText={helperText}
      required={required}
      requiredMark={requiredMark}
    >
      {({ controlId, describedBy, invalid }) => (
        <input
          id={controlId}
          className={`${styles.control} ${invalid ? styles.invalid : ''}`}
          type={secureTextEntry ? 'password' : typeMap[keyboardType]}
          inputMode={keyboardType === 'numeric' ? 'numeric' : undefined}
          autoComplete={autoComplete}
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
