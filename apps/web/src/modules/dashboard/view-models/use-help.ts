'use client';

import type { HelpAnswer } from '@app/domain';
import { useQueryClient } from '@tanstack/react-query';
import { queryKeys, useAppMutation, useAppQuery, useCommandKeys, useUseCases } from '@/shared';

const openHelpKey = [...queryKeys.panel, 'help'];

export function useOpenHelpRequests() {
  const useCases = useUseCases();
  return useAppQuery(openHelpKey, () => useCases.help.listOpenHelpRequests.execute());
}

export interface HelpAnswerInput {
  helpRequestId: string;
  answer: HelpAnswer;
}

/** Answers a request from the panel. A retry of the same answer reuses its idempotency key. */
export function useAnswerHelp() {
  const useCases = useUseCases();
  const queryClient = useQueryClient();
  const keys = useCommandKeys();
  const actionOf = ({ helpRequestId, answer }: HelpAnswerInput) =>
    `help:${helpRequestId}:${answer}`;
  return useAppMutation(
    (input: HelpAnswerInput) =>
      useCases.help.answerHelpRequest.execute({
        ...input,
        idempotencyKey: keys.keyFor(actionOf(input)),
      }),
    {
      onSuccess: async (_, input) => {
        keys.settle(actionOf(input));
        await queryClient.invalidateQueries({ queryKey: openHelpKey });
      },
    },
  );
}
