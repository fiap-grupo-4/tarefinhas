'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { focusHeading } from './focus-heading';
import { Failure } from './query-state';
import styles from './shared.module.css';

/**
 * A passing failure must lose no half-filled form and no one-time link: what is on screen stays
 * mounted, hidden and out of reach, until a check answers again.
 */
export function KeepOnFailure({
  failure,
  onRetry,
  children,
}: {
  failure: unknown;
  onRetry: () => unknown;
  children: ReactNode;
}) {
  const failed = Boolean(failure);
  const notice = useRef<HTMLDivElement>(null);
  const kept = useRef<HTMLDivElement>(null);
  const lastFocused = useRef<HTMLElement>(null);
  const wasFailed = useRef(false);

  // Hiding or removing what has the focus drops it on the body: a keyboard user would be lost.
  useEffect(() => {
    if (wasFailed.current === failed) return;
    wasFailed.current = failed;
    if (failed) return notice.current?.focus();
    if (lastFocused.current && kept.current?.contains(lastFocused.current)) {
      return lastFocused.current.focus();
    }
    focusHeading();
  }, [failed]);

  return (
    <>
      {failed ? (
        <div ref={notice} tabIndex={-1} className={styles.notice}>
          <Failure cause={failure} onRetry={onRetry} />
        </div>
      ) : null}
      <div
        ref={kept}
        className={styles.kept}
        hidden={failed}
        inert={failed}
        onFocus={(event) => (lastFocused.current = event.target)}
      >
        {children}
      </div>
    </>
  );
}
