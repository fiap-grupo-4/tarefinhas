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

export function useAppMutation<Input, Output>(
  run: (input: Input) => Promise<AppResult<Output>>,
  options: { onSuccess?: (output: Output, input: Input) => unknown } = {},
) {
  return useMutation({ mutationFn: (input: Input) => unwrap(run(input)), ...options });
}
