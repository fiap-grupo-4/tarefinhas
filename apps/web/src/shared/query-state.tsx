'use client';

import { t } from '@app/i18n';
import { ErrorState, Skeleton } from '@app/ui-web';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { errorMessage } from './errors';
import { focusHeading } from './focus-heading';
import styles from './shared.module.css';

export function Loading() {
  return (
    <div className={styles.loading} role="status">
      <span className={styles.srOnly}>{t('common.states.loading')}</span>
      <Skeleton shape="text" width="60%" />
      <Skeleton shape="rect" height="8rem" />
    </div>
  );
}

export function Failure({ cause, onRetry }: { cause: unknown; onRetry: () => unknown }) {
  return (
    <ErrorState
      message={errorMessage(cause)}
      actionLabel={t('common.actions.tryAgain')}
      onAction={() => void onRetry()}
    />
  );
}

interface QueryLike<T> {
  data: T | undefined;
  error: unknown;
  isError: boolean;
  /** How many times it has failed: tells a new query from one being asked again. */
  errorUpdateCount: number;
  isFetching: boolean;
  refetch(): unknown;
}

/** The loading, error and empty states of a screen that shows the answer of one query. */
export function QueryState<T>({
  query,
  isEmpty,
  empty,
  children,
}: {
  query: QueryLike<T>;
  isEmpty?: (data: T) => boolean;
  empty?: ReactNode;
  children: (data: T) => ReactNode;
}) {
  // A query with no data forgets its error while asking again. It is held here, so that the button
  // that was pressed stays on screen, and with it the focus.
  const [lastError, setLastError] = useState<unknown>();
  if (query.isError && query.error !== lastError) setLastError(query.error);
  const askingAgain =
    lastError !== undefined && query.data === undefined && query.errorUpdateCount > 0;
  const failed = query.isError || askingAgain;
  const retried = useRef(false);

  // The retry worked and its button is gone.
  useEffect(() => {
    if (!retried.current || failed) return;
    retried.current = false;
    if (document.activeElement === document.body) focusHeading();
  }, [failed]);

  function retry() {
    retried.current = true;
    return query.refetch();
  }

  if (failed) {
    return (
      <>
        <Failure cause={query.error ?? lastError} onRetry={retry} />
        {query.isFetching ? <Loading /> : null}
      </>
    );
  }
  if (query.data === undefined) return <Loading />;
  return isEmpty?.(query.data) ? empty : children(query.data);
}
