'use client';

import { type ReactNode, type RefObject, useEffect, useRef } from 'react';
import { isFocusLost } from '@/shared/focus-heading';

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

/**
 * Moves the focus only when the guardian is not working in a field: nothing has the focus, the focus
 * is on the submit button that sent the save (busy keeps it there), or it is inside the area that
 * asked for the result (a retry that is still on screen).
 */
export function isFocusFree(ownArea?: RefObject<HTMLElement | null>): boolean {
  if (isFocusLost()) return true;
  const active = document.activeElement;
  return active?.matches('button[type="submit"]') || Boolean(ownArea?.current?.contains(active));
}

/** A result that arrives later (a sync) moves the focus only when it is free, so typing is not lost. */
export function ResultNotice({
  cause,
  ownArea,
  children,
}: {
  cause: unknown;
  ownArea?: RefObject<HTMLElement | null>;
  children: ReactNode;
}) {
  const notice = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = notice.current;
    if (!element || cause === undefined || !isFocusFree(ownArea)) return;
    element.focus();
    element.scrollIntoView({ block: 'center' });
  }, [cause, ownArea]);

  return (
    <div ref={notice} tabIndex={-1}>
      {children}
    </div>
  );
}
