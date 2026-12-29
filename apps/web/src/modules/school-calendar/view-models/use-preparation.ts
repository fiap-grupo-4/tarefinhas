'use client';

import { ok, type IsoDate, type Points, type SchoolEvent } from '@app/domain';
import { useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import { queryKeys, useAppMutation, useAppQuery, useUseCases } from '@/shared';
import { useFamilyId } from './use-agenda';

export interface PreparationTask {
  title: string;
  day: IsoDate;
}

export interface PreparationResult {
  created: string[];
  failed: string[];
}

const PREPARATION_POINTS = 5 as Points;

/** The titles of the preparation tasks the event already has, archived ones included. */
async function existingTitles(useCases: ReturnType<typeof useUseCases>, eventId: string) {
  const listed = await useCases.tasks.listTasks.execute({ includeArchived: true });
  if (!listed.success) return listed;
  return ok(
    listed.data.filter(({ task }) => task.schoolEventId === eventId).map(({ task }) => task.title),
  );
}

export function useExistingPreparation(eventId: string) {
  const useCases = useUseCases();
  return useAppQuery([...queryKeys.tasks, 'school-event', eventId], () =>
    existingTitles(useCases, eventId),
  );
}

/**
 * One creation at a time per event, kept outside the panel: it can be closed by navigating away
 * and opened again while the first creation still runs.
 */
const queues = new Map<string, Promise<unknown>>();

function inTurn<T>(eventId: string, run: () => Promise<T>): Promise<T> {
  const next = (queues.get(eventId) ?? Promise.resolve()).then(run, run);
  queues.set(eventId, next);
  return next;
}

/** Creates the tasks the event does not have yet, so that trying again repeats none. */
export function useCreatePreparation(
  event: SchoolEvent,
  onSettled: (result: PreparationResult) => void,
) {
  const useCases = useUseCases();
  const familyId = useFamilyId();
  const queryClient = useQueryClient();
  const running = useRef(false);

  async function createMissing(tasks: PreparationTask[]) {
    const existing = await existingTitles(useCases, event.id);
    if (!existing.success) return existing;
    const categories = await useCases.tasks.listCategories.execute();
    if (!categories.success) return categories;
    const category = categories.data.find(({ skill }) => skill === 'STUDY') ?? categories.data[0];
    const result: PreparationResult = { created: [], failed: [] };
    for (const { title, day } of tasks) {
      if (existing.data.includes(title)) continue;
      const saved = await useCases.tasks.createTask.execute({
        familyId,
        childIds: [event.childId],
        task: {
          title,
          icon: 'book-open',
          categoryId: category?.id ?? '',
          schoolEventId: event.id,
          recurrence: { type: 'ONCE', date: day },
          period: 'AFTERNOON',
          confirmationLevel: 'TRUST',
          points: PREPARATION_POINTS,
          freeOrder: false,
        },
      });
      (saved.success ? result.created : result.failed).push(title);
    }
    return ok(result);
  }

  const createInTurn = (tasks: PreparationTask[]) => inTurn(event.id, () => createMissing(tasks));

  const mutation = useAppMutation(createInTurn, {
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.tasks });
      void queryClient.invalidateQueries({ queryKey: queryKeys.panel });
      void queryClient.invalidateQueries({ queryKey: queryKeys.day });
    },
  });

  function create(tasks: PreparationTask[]) {
    if (running.current) return;
    running.current = true;
    // Given to `mutate`, these stay silent once the panel is closed: whoever left is not pulled
    // back by an answer that arrives later.
    mutation.mutate(tasks, {
      onSuccess: onSettled,
      onSettled: () => (running.current = false),
    });
  }

  return { create, pending: mutation.isPending, result: mutation.data, failure: mutation.error };
}
