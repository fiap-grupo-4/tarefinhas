'use client';

import { useQueryClient } from '@tanstack/react-query';
import {
  failureCode,
  queryKeys,
  useAppMutation,
  useAppQuery,
  useCommandKeys,
  useUseCases,
} from '@/shared';

export function useConfirmationQueue() {
  const useCases = useUseCases();
  return useAppQuery(queryKeys.queue, () => useCases.confirmation.getConfirmationQueue.execute({}));
}

/** An item as the queue showed it. A resubmitted task has a new submission time, so a new action. */
export interface QueueRef {
  occurrenceId: string;
  submittedAt?: string | undefined;
}

/** Identifies one submission: the same task sent again after a return is a different key. */
export const queueRefKey = (ref: QueueRef) => `${ref.occurrenceId}@${ref.submittedAt ?? ''}`;

export function approveActionOf(refs: QueueRef[]): string {
  return `approve:${refs.map(queueRefKey).sort().join(',')}`;
}

export interface ReturnInput extends QueueRef {
  message: string;
}

export function returnActionOf(input: ReturnInput): string {
  return `return:${queueRefKey(input)}:${input.message}`;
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

/**
 * When the answer never arrived or the server failed, the decision may have been applied: a retry
 * must reuse the key. Any other refusal ends the action.
 */
const UNKNOWN_OUTCOME_CODES = new Set(['NETWORK_ERROR', 'REMOTE_ERROR', 'IDEMPOTENCY_CONFLICT']);
const isUnknownOutcome = (cause: unknown) => UNKNOWN_OUTCOME_CODES.has(failureCode(cause) ?? '');

/** Approves one occurrence or a batch. A retry of the same selection reuses its key. */
export function useApproveOccurrences() {
  const useCases = useUseCases();
  const keys = useCommandKeys();
  const refresh = useRefreshAfterDecision();
  return useAppMutation(
    (refs: QueueRef[]) =>
      useCases.confirmation.approveOccurrences.execute({
        occurrenceIds: refs.map((ref) => ref.occurrenceId),
        idempotencyKey: keys.keyFor(approveActionOf(refs)),
      }),
    {
      onSuccess: (_, refs) => keys.settle(approveActionOf(refs)),
      onError: (cause, refs) => {
        if (!isUnknownOutcome(cause)) keys.settle(approveActionOf(refs));
      },
      onSettled: () => refresh(),
    },
  );
}

export function useReturnOccurrence() {
  const useCases = useUseCases();
  const keys = useCommandKeys();
  const refresh = useRefreshAfterDecision();
  return useAppMutation(
    (input: ReturnInput) =>
      useCases.confirmation.returnOccurrence.execute({
        occurrenceId: input.occurrenceId,
        message: input.message,
        idempotencyKey: keys.keyFor(returnActionOf(input)),
      }),
    {
      onSuccess: (_, input) => keys.settle(returnActionOf(input)),
      onError: (cause, input) => {
        if (!isUnknownOutcome(cause)) keys.settle(returnActionOf(input));
      },
      onSettled: () => refresh(),
    },
  );
}
