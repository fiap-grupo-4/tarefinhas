'use client';

import { Heading } from '@app/ui-web';
import { useId, type ReactNode, type Ref } from 'react';
import { sharedStyles } from '@/shared';
import styles from './store.module.css';

/** A titled section whose heading can receive the focus of an item that left the list. */
export function FocusableSection({
  title,
  headingRef,
  action,
  children,
}: {
  title: string;
  headingRef: Ref<HTMLDivElement>;
  action?: ReactNode;
  children: ReactNode;
}) {
  const headingId = useId();
  return (
    <section className={sharedStyles.stack} aria-labelledby={headingId}>
      <div className={styles.header}>
        <div id={headingId} ref={headingRef} tabIndex={-1}>
          <Heading level={2}>{title}</Heading>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
