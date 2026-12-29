'use client';

import { queryKeys, useAppQuery, useUseCases } from '@/shared';

export function useDayEntries(childId: string, day: string) {
  const useCases = useUseCases();
  return useAppQuery([...queryKeys.day, childId, day], () =>
    useCases.dashboard.getMyDay.execute({ childId, day }),
  );
}

export function useDayHelpRequests(childId: string, day: string) {
  const useCases = useUseCases();
  return useAppQuery([...queryKeys.day, 'help', childId, day], () =>
    useCases.help.listHelpRequestsByDay.execute({ childId, from: day, to: day }),
  );
}
