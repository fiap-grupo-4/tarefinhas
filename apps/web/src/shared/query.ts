'use client';

import type { AppResult } from '@app/application';
import { useMutation, useQuery, type MutationKey, type QueryKey } from '@tanstack/react-query';
import { useRef } from 'react';
import { sendNow, unwrap } from './result';

export function useAppQuery<T>(
  queryKey: QueryKey,
  run: () => Promise<AppResult<T>>,
  options: { enabled?: boolean } = {},
) {
  return useQuery({ queryKey, queryFn: () => unwrap(run()), ...options });
}

export function useAppMutation<Input, Output>(
  run: (input: Input) => Promise<AppResult<Output>>,
  options: {
    onSuccess?: (output: Output, input: Input) => unknown;
    onError?: (error: unknown, input: Input) => unknown;
  } = {},
) {
  return useMutation({
    mutationFn: (input: Input) => sendNow(() => run(input)),
    ...options,
  });
}

/**
 * For passwords and PINs. The mutation cache keeps what each command was given, so the secret
 * reaches this one without passing through it.
 */
export function useSecretMutation<Input, Output>(
  run: (input: Input) => Promise<AppResult<Output>>,
  options: {
    onSuccess?: (output: Output) => unknown;
    onSettled?: () => unknown;
    mutationKey?: MutationKey;
    gcTime?: number;
  } = {},
) {
  const secret = useRef<Input>(undefined);
  const { isPending, isSuccess, error, reset, mutateAsync } = useMutation({
    mutationFn: () => {
      const input = secret.current as Input;
      secret.current = undefined;
      return sendNow(() => run(input));
    },
    ...options,
  });
  return {
    isPending,
    isSuccess,
    error,
    reset,
    mutateAsync: (input: Input) => {
      secret.current = input;
      return mutateAsync();
    },
  };
}
