'use client';

import type { Child } from '@app/domain';
import { t } from '@app/i18n';
import styles from '../dashboard.module.css';

export function ChildPicker({
  family,
  selectedId,
  onPick,
}: {
  family: Child[];
  selectedId: string;
  onPick: (childId: string) => void;
}) {
  return (
    <div role="group" aria-label={t('parents.day.childGroup')} className={styles.weekNav}>
      {family.map((child) => (
        <button
          key={child.id}
          type="button"
          aria-pressed={child.id === selectedId}
          className={styles.chip}
          onClick={() => onPick(child.id)}
        >
          {child.nickname}
        </button>
      ))}
    </div>
  );
}
