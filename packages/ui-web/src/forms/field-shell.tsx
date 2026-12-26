import { useId, type ReactNode } from 'react';
import { Icon } from '../base/icon/icon';
import styles from './field-shell.module.scss';

export interface FieldControlIds {
  controlId: string;
  labelId: string;
  describedBy?: string | undefined;
  invalid: boolean;
}

interface FieldShellProps {
  label: string;
  error?: string | undefined;
  helperText?: string | undefined;
  required?: boolean;
  mode?: 'input' | 'group';
  children: (ids: FieldControlIds) => ReactNode;
}

export function FieldShell({
  label,
  error,
  helperText,
  required = false,
  mode = 'input',
  children,
}: FieldShellProps) {
  const id = useId();
  const controlId = `${id}-control`;
  const labelId = `${id}-label`;
  const helperId = helperText ? `${id}-helper` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [errorId, helperId].filter(Boolean).join(' ') || undefined;
  const requiredMark = required ? (
    <span aria-hidden="true" className={styles.required}>
      *
    </span>
  ) : null;

  return (
    <div className={styles.field}>
      {mode === 'input' ? (
        <label className={styles.label} htmlFor={controlId}>
          {label}
          {requiredMark}
        </label>
      ) : (
        <span className={styles.label} id={labelId}>
          {label}
          {requiredMark}
        </span>
      )}
      {children({ controlId, labelId, describedBy, invalid: Boolean(error) })}
      {helperText ? (
        <p id={helperId} className={styles.helper}>
          {helperText}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className={styles.error} role="alert">
          <Icon name="circle-alert" />
          {error}
        </p>
      ) : null}
    </div>
  );
}
