'use client';

import { useQueryClient } from '@tanstack/react-query';
import { queryKeys, useAppMutation, useAppQuery, useCommandKeys, useUseCases } from '@/shared';

export function useConfirmationQueue() {
  const useCases = useUseCases();
  return useAppQuery(queryKeys.queue, () => useCases.confirmation.getConfirmationQueue.execute({}));
}

/** Points and the day change with every decision, so those screens are refreshed too. */
function useRefreshAfterDecision() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all(
      [queryKeys.queue, queryKeys.panel, queryKeys.day].map((queryKey) =>
        queryClient.invalidateQueries({ queryKey }),
      ),
    );
}

/** Approves one occurrence or a batch. A retry of the same selection reuses its key. */
export function useApproveOccurrences() {
  const useCases = useUseCases();
  const keys = useCommandKeys();
  const refresh = useRefreshAfterDecision();
  const actionOf = (occurrenceIds: string[]) => `approve:${[...occurrenceIds].sort().join(',')}`;
  return useAppMutation(
    (occurrenceIds: string[]) =>
      useCases.confirmation.approveOccurrences.execute({
        occurrenceIds,
        idempotencyKey: keys.keyFor(actionOf(occurrenceIds)),
      }),
    {
      onSuccess: async (_, occurrenceIds) => {
        keys.settle(actionOf(occurrenceIds));
        await refresh();
      },
    },
  );
}

export interface ReturnInput {
  occurrenceId: string;
  message: string;
}

export function useReturnOccurrence() {
  const useCases = useUseCases();
  const keys = useCommandKeys();
  const refresh = useRefreshAfterDecision();
  const actionOf = ({ occurrenceId, message }: ReturnInput) => `return:${occurrenceId}:${message}`;
  return useAppMutation(
    (input: ReturnInput) =>
      useCases.confirmation.returnOccurrence.execute({
        ...input,
        idempotencyKey: keys.keyFor(actionOf(input)),
      }),
    {
      onSuccess: async (_, input) => {
        keys.settle(actionOf(input));
        await refresh();
      },
    },
  );
}
