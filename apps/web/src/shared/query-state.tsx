'use client';

import { t } from '@app/i18n';
import { ErrorState, Skeleton } from '@app/ui-web';
import type { ReactNode } from 'react';
import { errorMessage } from './errors';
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
  if (query.isError) return <Failure cause={query.error} onRetry={query.refetch} />;
  if (query.data === undefined) return <Loading />;
  return isEmpty?.(query.data) ? empty : children(query.data);
}
