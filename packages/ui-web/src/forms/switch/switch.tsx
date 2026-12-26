import type { SwitchProps } from '@app/ui-contracts';
import { FieldShell } from '../field-shell';
import styles from './switch.module.scss';

export function Switch({
  label,
  value,
  onValueChange,
  disabled = false,
  error,
  helperText,
  required = false,
  accessibilityHint,
  testID,
}: SwitchProps) {
  return (
    <FieldShell
      label={label}
      error={error}
      helperText={helperText}
      required={required}
      mode="group"
    >
      {({ labelId, describedBy, invalid }) => (
        <button
          type="button"
          role="switch"
          className={styles.switch}
          onClick={() => onValueChange(!value)}
          disabled={disabled}
          aria-checked={value}
          aria-labelledby={labelId}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          aria-description={accessibilityHint}
          data-testid={testID}
        >
          <span className={styles.thumb} aria-hidden="true" />
        </button>
      )}
    </FieldShell>
  );
}
