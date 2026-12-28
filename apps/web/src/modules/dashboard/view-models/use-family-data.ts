'use client';

import { queryKeys, useAppQuery, useUseCases } from '@/shared';

/** Who the panel and the day talk about: the children of the family, without the archived ones. */
export function useFamilyChildren() {
  const useCases = useUseCases();
  return useAppQuery(queryKeys.children, () => useCases.children.listChildren.execute({}));
}

export function useConfirmationCount() {
  const useCases = useUseCases();
  return useAppQuery(queryKeys.queue, () =>
    useCases.confirmation.getConfirmationQueue.execute({}),
  );
}

export function useSchoolEvents(from: string, to: string) {
  const useCases = useUseCases();
  return useAppQuery([...queryKeys.panel, 'events', from, to], () =>
    useCases.schoolCalendar.listSchoolEvents.execute({ from, to }),
  );
}
