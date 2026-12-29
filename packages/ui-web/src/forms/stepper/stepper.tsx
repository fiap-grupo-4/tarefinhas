import type { StepperProps } from '@app/ui-contracts';
import { Icon } from '../../base/icon/icon';
import { FieldShell } from '../field-shell';
import styles from './stepper.module.scss';

export function Stepper({
  label,
  value,
  min = 0,
  max = 10,
  step = 1,
  onValueChange,
  disabled = false,
  error,
  helperText,
  required = false,
  accessibilityHint,
  testID,
  increaseLabel = `Increase ${label}`,
  decreaseLabel = `Decrease ${label}`,
}: StepperProps) {
  const canDecrease = !disabled && value - step >= min;
  const canIncrease = !disabled && value + step <= max;

  return (
    <FieldShell
      label={label}
      error={error}
      helperText={helperText}
      required={required}
      mode="group"
    >
      {({ describedBy }) => (
        <div className={styles.stepper} aria-describedby={describedBy} data-testid={testID}>
          <button
            type="button"
            className={styles.button}
            onClick={() => onValueChange(value - step)}
            disabled={!canDecrease}
            aria-label={decreaseLabel}
          >
            <Icon name="minus" />
          </button>
          <span className={styles.value} aria-live="polite">
            {value}
          </span>
          <button
            type="button"
            className={styles.button}
            onClick={() => onValueChange(value + step)}
            disabled={!canIncrease}
            aria-label={increaseLabel}
            aria-description={accessibilityHint}
          >
            <Icon name="plus" />
          </button>
        </div>
      )}
    </FieldShell>
  );
}
