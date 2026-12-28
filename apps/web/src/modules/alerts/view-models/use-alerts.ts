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

interface AnswerAttempt {
  helpRequestId: string;
  answer: HelpAnswer;
  idempotencyKey: string;
}

function attemptFor(
  attempt: { current: AnswerAttempt | undefined },
  input: { helpRequestId: string; answer: HelpAnswer },
): AnswerAttempt {
  const previous = attempt.current;
  if (
    previous &&
    previous.helpRequestId === input.helpRequestId &&
    previous.answer === input.answer
  ) {
    return previous;
  }
  return { ...input, idempotencyKey: crypto.randomUUID() };
}

/** A retry of the same answer keeps its key, so the API treats it as one command. */
export function useAnswerHelpRequest() {
  const useCases = useUseCases();
  const queryClient = useQueryClient();
  const attempt = useRef<AnswerAttempt | undefined>(undefined);
  return useAppMutation(
    (input: { helpRequestId: string; answer: HelpAnswer }) => {
      const current = attemptFor(attempt, input);
      attempt.current = current;
      return useCases.help.answerHelpRequest.execute({
        ...input,
        idempotencyKey: current.idempotencyKey,
      });
    },
    {
      onSuccess: async () => {
        attempt.current = undefined;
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
