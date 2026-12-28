import type { CheckboxProps } from '@app/ui-contracts';
import { FieldShell } from '../field-shell';
import styles from './checkbox.module.scss';

export function Checkbox({
  label,
  checked,
  onCheckedChange,
  disabled = false,
  error,
  helperText,
  required = false,
  requiredMark,
  accessibilityHint,
  testID,
}: CheckboxProps & { requiredMark?: string }) {
  return (
    <FieldShell
      label={label}
      error={error}
      helperText={helperText}
      required={required}
      requiredMark={requiredMark}
      inline
    >
      {({ controlId, describedBy, invalid }) => (
        <span className={styles.row}>
          <input
            id={controlId}
            className={styles.input}
            type="checkbox"
            checked={checked}
            onChange={(event) => onCheckedChange(event.target.checked)}
            disabled={disabled}
            required={required}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            aria-description={accessibilityHint}
            data-testid={testID}
          />
        </span>
      )}
    </FieldShell>
  );
}
