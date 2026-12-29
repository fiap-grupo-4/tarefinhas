'use client';

import { useId } from 'react';
import styles from './agenda.module.css';

/**
 * A checkbox beside its title and details. The `ui-web` one stacks label, box and helper in three
 * lines, which does not read as one item of a list.
 */
export function ChoiceRow({
  title,
  details,
  checked,
  disabled = false,
  onToggle,
}: {
  title: string;
  details: string;
  checked: boolean;
  disabled?: boolean;
  onToggle: () => void;
}) {
  const id = useId();
  const detailsId = `${id}-details`;
  return (
    <div className={styles.choice}>
      <input
        id={id}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={onToggle}
        aria-describedby={detailsId}
      />
      <span>
        <label htmlFor={id}>{title}</label>
        <span id={detailsId} className={styles.details}>
          {details}
        </span>
      </span>
    </div>
  );
}
