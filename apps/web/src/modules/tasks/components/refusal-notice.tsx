'use client';

import { type ReactNode, useEffect, useRef } from 'react';

/**
 * A refused save is announced where the guardian is working: the notice takes the focus and comes
 * into view, otherwise the banner can sit above the fold and the press looks like it did nothing.
 * The cause is the refusal itself, so a second refusal focuses the notice again.
 */
export function RefusalNotice({ cause, children }: { cause: unknown; children: ReactNode }) {
  const notice = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = notice.current;
    if (!element || cause === undefined) return;
    element.focus();
    element.scrollIntoView({ block: 'center' });
  }, [cause]);

  return (
    <div ref={notice} tabIndex={-1}>
      {children}
    </div>
  );
}
