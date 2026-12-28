'use client';

import { ok, type SchoolEvent } from '@app/domain';
import { useRef } from 'react';
import { useAppMutation, useUseCases } from '@/shared';
import { eventTypeOf } from '../agenda-rules';
import type { IcsEvent } from '../ics';
import { useFamilyId, useRefreshAgenda } from './use-agenda';

export interface ImportResult {
  imported: number;
  failed: IcsEvent[];
}

export function isInAgenda(candidate: IcsEvent, childId: string, agenda: SchoolEvent[]) {
  const title = candidate.title.toLocaleLowerCase('pt-BR');
  return agenda.some(
    (event) =>
      event.childId === childId &&
      event.day === candidate.day &&
      event.title.toLocaleLowerCase('pt-BR') === title,
  );
}

export function useImportEvents(onSettled: (result: ImportResult, events: IcsEvent[]) => void) {
  const useCases = useUseCases();
  const familyId = useFamilyId();
  const refresh = useRefreshAgenda();
  const running = useRef(false);

  const mutation = useAppMutation(
    async ({ childId, events }: { childId: string; events: IcsEvent[] }) => {
      const result: ImportResult = { imported: 0, failed: [] };
      for (const event of events) {
        const { title, day, startTime } = event;
        const saved = await useCases.schoolCalendar.createSchoolEvent.execute({
          familyId,
          event: {
            childId,
            type: eventTypeOf(title),
            title,
            day,
            ...(startTime ? { startTime } : {}),
          },
        });
        if (saved.success) result.imported += 1;
        else result.failed.push(event);
      }
      return ok(result);
    },
    {
      onSuccess: async (result, { events }) => {
        // The agenda is read again first, so that what was saved shows up as already there.
        await refresh();
        onSettled(result, events);
      },
    },
  );

  function run(childId: string, events: IcsEvent[]) {
    if (running.current) return;
    running.current = true;
    mutation.mutate({ childId, events }, { onSettled: () => (running.current = false) });
  }

  return { run, pending: mutation.isPending, result: mutation.data, failure: mutation.error };
}
