'use client';

import type { AppResult } from '@app/application';
import { useMutation, useQuery, type QueryKey } from '@tanstack/react-query';
import { unwrap } from './result';

export function useAppQuery<T>(
  queryKey: QueryKey,
  run: () => Promise<AppResult<T>>,
  options: { enabled?: boolean } = {},
) {
  return useQuery({ queryKey, queryFn: () => unwrap(run()), ...options });
}

export interface MutationCallbacks<Input, Output> {
  onSuccess?: (output: Output, input: Input) => unknown;
  onError?: (cause: unknown, input: Input) => unknown;
  /** Runs after success or failure: a failed command must still reload what it may have changed. */
  onSettled?: (output: Output | undefined, cause: unknown, input: Input) => unknown;
}

export function useAppMutation<Input, Output>(
  run: (input: Input) => Promise<AppResult<Output>>,
  callbacks: MutationCallbacks<Input, Output> = {},
) {
  return useMutation({ mutationFn: (input: Input) => unwrap(run(input)), ...callbacks });
}
