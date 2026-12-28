'use client';

import type { FamilyEventTopic } from '@app/application';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { queryKeys } from './query-keys';
import { useUseCases } from './services';

const STALE_AFTER: Record<FamilyEventTopic, readonly (readonly string[])[]> = {
  occurrence: [queryKeys.queue, queryKeys.panel, queryKeys.day, queryKeys.history],
  help_request: [queryKeys.alerts, queryKeys.panel, queryKeys.day],
  redemption: [queryKeys.rewards],
  points_ledger: [queryKeys.panel, queryKeys.rewards],
  notification: [queryKeys.alerts],
  preferences: [queryKeys.settings],
  daily_choice: [queryKeys.day, queryKeys.panel],
  school_event: [queryKeys.agenda, queryKeys.panel],
  child_achievement: [queryKeys.panel],
};

export function useFamilyRealtime(familyId: string | undefined) {
  const useCases = useUseCases();
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!familyId) return;
    return useCases.alerts.subscribeToFamilyEvents.execute({
      familyId,
      onEvent: ({ topic }) => {
        for (const queryKey of STALE_AFTER[topic]) void queryClient.invalidateQueries({ queryKey });
      },
    });
  }, [useCases, queryClient, familyId]);
}
