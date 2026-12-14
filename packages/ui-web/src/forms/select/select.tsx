import type { SelectProps } from '@app/ui-contracts';
import { FieldShell } from '../field-shell';
import styles from '../control.module.scss';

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
  return (
    <FieldShell label={label} error={error} helperText={helperText} required={required}>
      {({ controlId, describedBy, invalid }) => (
        <select
          id={controlId}
          className={`${styles.control} ${invalid ? styles.invalid : ''}`}
          value={value ?? ''}
          onChange={(event) => onValueChange(event.target.value as T)}
          disabled={disabled}
          required={required}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          aria-description={accessibilityHint}
          data-testid={testID}
        >
          {value === undefined ? <option value="" disabled hidden /> : null}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )}
    </FieldShell>
  );
}
