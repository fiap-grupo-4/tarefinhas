'use client';

import { Surface } from '@app/ui-web';
import type { ComponentProps, ReactNode } from 'react';
import styles from '../dashboard.module.css';

/** One of the four totals of the panel. All four share this layout; `action` is an optional link. */
type Tone = NonNullable<ComponentProps<typeof Surface>['tone']>;

export function TotalCard({
  tone,
  value,
  label,
  action,
}: {
  tone: Tone;
  value: string | number;
  label: string;
  action?: ReactNode;
}) {
  return (
    <Surface tone={tone} padding={4}>
      <div className={styles.total}>
        <span className={styles.totalValue}>{value}</span>
        <span className={styles.totalLabel}>{label}</span>
        {action ? <span className={styles.totalAction}>{action}</span> : null}
      </div>
    </Surface>
  );
}
