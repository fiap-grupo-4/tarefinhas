import type { TimeFieldProps } from '@app/ui-contracts';
import { FieldShell } from '../field-shell';
import styles from '../control.module.scss';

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
  return (
    <FieldShell label={label} error={error} helperText={helperText} required={required}>
      {({ controlId, describedBy, invalid }) => (
        <input
          id={controlId}
          className={`${styles.control} ${styles.time} ${invalid ? styles.invalid : ''}`}
          type="time"
          value={value ?? ''}
          onChange={(event) => onValueChange(event.target.value)}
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
