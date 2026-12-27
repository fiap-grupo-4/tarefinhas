import { useRef } from 'react';
import type { SegmentedControlProps } from '@app/ui-contracts';
import { FieldShell } from '../field-shell';
import styles from './segmented-control.module.scss';

export function SegmentedControl<T extends string = string>({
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
}: SegmentedControlProps<T>) {
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const moveSelection = (index: number, delta: number) => {
    const next = (index + delta + options.length) % options.length;
    optionRefs.current[next]?.focus();
    onValueChange(options[next]!.value);
  };

  return (
    <FieldShell
      label={label}
      error={error}
      helperText={helperText}
      required={required}
      mode="group"
    >
      {({ labelId, describedBy }) => (
        <div
          role="radiogroup"
          className={styles.group}
          aria-labelledby={labelId}
          aria-describedby={describedBy}
          aria-description={accessibilityHint}
          data-testid={testID}
        >
          {options.map((option, index) => {
            const selected = option.value === value;
            return (
              <button
                key={option.value}
                ref={(element) => {
                  optionRefs.current[index] = element;
                }}
                type="button"
                role="radio"
                className={`${styles.option} ${selected ? styles.selected : ''}`}
                onClick={() => onValueChange(option.value)}
                onKeyDown={(event) => {
                  if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
                    event.preventDefault();
                    moveSelection(index, 1);
                  }
                  if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
                    event.preventDefault();
                    moveSelection(index, -1);
                  }
                }}
                disabled={disabled}
                aria-checked={selected}
                tabIndex={selected ? 0 : -1}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      )}
    </FieldShell>
  );
}
