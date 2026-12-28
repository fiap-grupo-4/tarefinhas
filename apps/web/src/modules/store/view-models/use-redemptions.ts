'use client';

import type { RedemptionResult, RedemptionSummary } from '@app/application';
import { useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import { queryKeys, useAppMutation, useAppQuery, useUseCases } from '@/shared';

export function usePendingRedemptions() {
  const useCases = useUseCases();
  return useAppQuery([...queryKeys.rewards, 'redemptions'], () =>
    useCases.store.listPendingRedemptions.execute(),
  );
}

type Resolution = { action: 'deliver' | 'cancel'; redemption: RedemptionSummary };

/** Delivers or cancels a redemption, one at a time. */
export function useResolveRedemption(
  onResolved: (resolution: Resolution, result: RedemptionResult) => void,
) {
  const useCases = useUseCases();
  const queryClient = useQueryClient();
  const running = useRef(false);
  const mutation = useAppMutation(
    async ({ action, redemption }: Resolution) => {
      const command =
        action === 'deliver' ? useCases.store.deliverRedemption : useCases.store.cancelRedemption;
      const result = await command.execute({ redemptionId: redemption.id });
      // A refusal can mean someone else resolved it, so the list is read again either way.
      await queryClient.invalidateQueries({ queryKey: queryKeys.rewards });
      void queryClient.invalidateQueries({ queryKey: queryKeys.panel });
      return result;
    },
    { onSuccess: (result, resolution) => onResolved(resolution, result) },
  );

  function resolve(resolution: Resolution) {
    if (running.current) return;
    running.current = true;
    mutation.mutate(resolution, { onSettled: () => (running.current = false) });
  }

  return {
    resolve,
    reset: mutation.reset,
    pending: mutation.isPending,
    failure: mutation.error,
    failedId: mutation.error ? mutation.variables?.redemption.id : undefined,
  };
}
