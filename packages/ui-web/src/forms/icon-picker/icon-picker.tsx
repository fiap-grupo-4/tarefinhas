import type { IconName } from '@app/icons';
import { useRef } from 'react';
import type { IconPickerProps } from '@app/ui-contracts';
import { Icon } from '../../base/icon/icon';
import { FieldShell } from '../field-shell';
import styles from './icon-picker.module.scss';

export function IconPicker({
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
  optionLabels = {},
}: IconPickerProps & { optionLabels?: Partial<Record<IconName, string>> }) {
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const moveSelection = (index: number, delta: number) => {
    const next = (index + delta + options.length) % options.length;
    optionRefs.current[next]?.focus();
    onValueChange(options[next]!);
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
          {options.map((iconName, index) => {
            const selected = iconName === value;
            return (
              <button
                key={iconName}
                ref={(element) => {
                  optionRefs.current[index] = element;
                }}
                type="button"
                role="radio"
                className={
                  optionLabels[iconName]
                    ? styles.labelled
                    : `${styles.option} ${selected ? styles.selected : ''}`
                }
                onClick={() => onValueChange(iconName)}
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
                aria-invalid={error ? true : undefined}
                aria-label={optionLabels[iconName] ?? iconName}
                tabIndex={selected || (!options.includes(value!) && index === 0) ? 0 : -1}
              >
                {optionLabels[iconName] ? (
                  <>
                    <span className={`${styles.option} ${selected ? styles.selected : ''}`}>
                      <Icon name={iconName} size={32} />
                    </span>
                    <span>{optionLabels[iconName]}</span>
                  </>
                ) : (
                  <Icon name={iconName} size={32} />
                )}
              </button>
            );
          })}
        </div>
      )}
    </FieldShell>
  );
}
