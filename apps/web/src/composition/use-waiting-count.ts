'use client';

import { queryKeys, useAppQuery, useUseCases } from '@/shared';

/** How much waits for a guardian. A failed reading shows no number and interrupts nothing. */
export function useWaitingCount(enabled: boolean) {
  const useCases = useUseCases();
  const queue = useAppQuery(
    queryKeys.queue,
    () => useCases.confirmation.getConfirmationQueue.execute({}),
    { enabled },
  );
  return queue.data?.length ?? 0;
}
