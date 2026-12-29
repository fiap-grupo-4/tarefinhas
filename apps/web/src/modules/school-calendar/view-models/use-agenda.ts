'use client';

import type { IsoDate, SchoolEvent } from '@app/domain';
import { useQueryClient } from '@tanstack/react-query';
import { queryKeys, useAppMutation, useAppQuery, useSession, useUseCases } from '@/shared';

export type EventFields = Pick<SchoolEvent, 'childId' | 'type' | 'title' | 'day'> & {
  startTime: string | undefined;
};

export function useChildren() {
  const useCases = useUseCases();
  return useAppQuery(queryKeys.children, () => useCases.children.listChildren.execute({}));
}

export function useFamilyId() {
  const session = useSession().data;
  return session?.status === 'GUARDIAN' ? session.familyId : '';
}

export function useEvents(from: IsoDate, to: IsoDate) {
  const useCases = useUseCases();
  return useAppQuery(
    [...queryKeys.agenda, from, to],
    () => useCases.schoolCalendar.listSchoolEvents.execute({ from, to }),
    { enabled: from !== '' },
  );
}

export function useRefreshAgenda() {
  const queryClient = useQueryClient();
  return async () => {
    // The week is not on screen while a form is: read it now, or the focus would land on a row
    // that moves as soon as it comes back.
    await queryClient.invalidateQueries({ queryKey: queryKeys.agenda, refetchType: 'all' });
    void queryClient.invalidateQueries({ queryKey: queryKeys.panel });
    void queryClient.invalidateQueries({ queryKey: queryKeys.day });
  };
}

/** Registers an event, or changes the one with `eventId`. */
export function useSaveEvent(onSaved: (event: SchoolEvent) => void) {
  const useCases = useUseCases();
  const familyId = useFamilyId();
  const refresh = useRefreshAgenda();
  return useAppMutation(
    ({ eventId, startTime, ...fields }: EventFields & { eventId?: string | undefined }) => {
      const time = startTime ? { startTime } : {};
      return eventId
        ? useCases.schoolCalendar.updateSchoolEvent.execute({
            eventId,
            // Present even when empty, so that clearing the time is saved.
            changes: { ...fields, startTime: startTime || undefined },
          })
        : useCases.schoolCalendar.createSchoolEvent.execute({
            familyId,
            event: { ...fields, ...time },
          });
    },
    {
      onSuccess: async (event) => {
        await refresh();
        onSaved(event);
      },
    },
  );
}

export function useDeleteEvent(onDeleted: (event: SchoolEvent) => void) {
  const useCases = useUseCases();
  const refresh = useRefreshAgenda();
  return useAppMutation(
    (event: SchoolEvent) =>
      useCases.schoolCalendar.deleteSchoolEvent.execute({ eventId: event.id }),
    {
      onSuccess: async (_, event) => {
        await refresh();
        onDeleted(event);
      },
    },
  );
}
