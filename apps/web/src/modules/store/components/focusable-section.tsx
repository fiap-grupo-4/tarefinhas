'use client';

import { Heading } from '@app/ui-web';
import { useId, type ReactNode, type Ref } from 'react';
import { sharedStyles } from '@/shared';

/** A titled section whose heading can receive the focus of an item that left the list. */
export function FocusableSection({
  title,
  headingRef,
  children,
}: {
  title: string;
  headingRef: Ref<HTMLDivElement>;
  children: ReactNode;
}) {
  const headingId = useId();
  return (
    <section className={sharedStyles.stack} aria-labelledby={headingId}>
      <div id={headingId} ref={headingRef} tabIndex={-1}>
        <Heading level={2}>{title}</Heading>
      </div>
      {children}
    </section>
  );
}
