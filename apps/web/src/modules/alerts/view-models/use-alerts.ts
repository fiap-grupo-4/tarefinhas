'use client';

import type { HelpAnswer } from '@app/domain';
import { t } from '@app/i18n';
import { useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import { hourLabel } from './digest-hours';
import { queryKeys, useAppMutation, useAppQuery, useToast, useUseCases } from '@/shared';

const helpKey = [...queryKeys.alerts, 'help'];
const notificationsKey = [...queryKeys.alerts, 'notifications'];
const digestKey = [...queryKeys.alerts, 'digest'];

export function useOpenHelpRequests() {
  const useCases = useUseCases();
  return useAppQuery(helpKey, () => useCases.help.listOpenHelpRequests.execute());
}

export function useNotifications() {
  const useCases = useUseCases();
  return useAppQuery(notificationsKey, () => useCases.alerts.listNotifications.execute({}));
}

export function useMarkNotificationRead() {
  const useCases = useUseCases();
  const queryClient = useQueryClient();
  return useAppMutation(
    (notificationId: string) => useCases.alerts.markNotificationRead.execute({ notificationId }),
    {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: notificationsKey }),
    },
  );
}

interface AnswerInput {
  helpRequestId: string;
  answer: HelpAnswer;
}

/** One key per request and answer: a retry reuses it even after another answer went in between. */
const attemptKey = ({ helpRequestId, answer }: AnswerInput) => `${helpRequestId}:${answer}`;

/**
 * Only a failure the server did not decide keeps the key: the same answer may be sent again with it.
 * A definitive refusal spends it, so the next try is a new command.
 */
const RETRYABLE_FAILURES = new Set([
  'NETWORK_ERROR',
  'REMOTE_ERROR',
  'INTERNAL_ERROR',
  'IDEMPOTENCY_CONFLICT',
]);

export function useAnswerHelpRequest() {
  const useCases = useUseCases();
  const queryClient = useQueryClient();
  const keys = useRef(new Map<string, string>());
  return useAppMutation(
    async (input: AnswerInput) => {
      const key = attemptKey(input);
      const idempotencyKey = keys.current.get(key) ?? crypto.randomUUID();
      keys.current.set(key, idempotencyKey);
      const result = await useCases.help.answerHelpRequest.execute({ ...input, idempotencyKey });
      if (!result.success && !RETRYABLE_FAILURES.has(result.error.code)) keys.current.delete(key);
      return result;
    },
    {
      onSuccess: async (_output, input) => {
        keys.current.delete(attemptKey(input));
        await queryClient.invalidateQueries({ queryKey: helpKey });
      },
    },
  );
}

export function useDigestTime() {
  const useCases = useUseCases();
  return useAppQuery(digestKey, () => useCases.alerts.getDigestTime.execute());
}

export function useSetDigestTime() {
  const useCases = useUseCases();
  const queryClient = useQueryClient();
  const { show } = useToast();
  return useAppMutation(
    (digestTime: string | null) => useCases.alerts.setDigestTime.execute({ digestTime }),
    {
      onSuccess: async ({ digestTime }) => {
        await queryClient.invalidateQueries({ queryKey: digestKey });
        show(
          digestTime === null
            ? t('parents.alerts.digestOffSaved')
            : t('parents.alerts.digestUpdated', { hour: hourLabel(digestTime) }),
        );
      },
    },
  );
}
