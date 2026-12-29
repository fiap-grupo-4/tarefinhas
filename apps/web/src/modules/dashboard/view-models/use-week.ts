'use client';

import { useQueries } from '@tanstack/react-query';
import { queryKeys, unwrap, useUseCases } from '@/shared';

/** The week of every child at once, so the panel can total them. */
export function useChildrenWeeks(childIds: string[], weekOf: string) {
  const useCases = useUseCases();
  return useQueries({
    queries: childIds.map((childId) => ({
      queryKey: [...queryKeys.panel, 'week', childId, weekOf],
      queryFn: () => unwrap(useCases.dashboard.getWeeklyPanel.execute({ childId, weekOf })),
    })),
  });
}
