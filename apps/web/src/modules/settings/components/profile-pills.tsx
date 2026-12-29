'use client';

import { useId } from 'react';
import styles from './profile-pills.module.css';

export interface PillOption {
  key: string;
  label: string;
}

/** One choice among profiles: a radio group drawn as pills, the chosen one filled. */
export function ProfilePills({
  label,
  options,
  value,
  onChoose,
}: {
  label: string;
  options: PillOption[];
  value: string;
  onChoose: (key: string) => void;
}) {
  const group = useId();
  return (
    <fieldset className={styles.pills}>
      <legend className={styles.legend}>{label}</legend>
      {options.map((option) => {
        const chosen = option.key === value;
        return (
          <label key={option.key} className={styles.pill} data-checked={chosen}>
            <input
              className={styles.input}
              type="radio"
              name={group}
              value={option.key}
              checked={chosen}
              onChange={() => onChoose(option.key)}
            />
            {option.label}
          </label>
        );
      })}
    </fieldset>
  );
}
