import type { ReactNode } from 'react';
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
  return (
    <>
      {failed ? (
        <div className={styles.notice}>
          <Failure cause={failure} onRetry={onRetry} />
        </div>
      ) : null}
      <div className={styles.kept} hidden={failed} inert={failed}>
        {children}
      </div>
    </>
  );
}
