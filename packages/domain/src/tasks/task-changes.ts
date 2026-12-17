import type { IsoDate } from '../shared';
import type { Occurrence } from './occurrence';
import type { Task } from './task';

export interface OccurrenceChangePlan {
  update: Occurrence[];
  remove: string[];
}

function isFutureNotStarted(occurrence: Occurrence, today: IsoDate): boolean {
  return occurrence.status === 'PENDING' && occurrence.day >= today && occurrence.currentStep === 0;
}

export function applyTaskChangeToOccurrences(
  task: Task,
  occurrences: readonly Occurrence[],
  today: IsoDate,
): OccurrenceChangePlan {
  const affected = occurrences.filter(
    (occurrence) => occurrence.taskId === task.id && isFutureNotStarted(occurrence, today),
  );
  if (task.archived) return { update: [], remove: affected.map((occurrence) => occurrence.id) };
  return {
    update: affected.map((occurrence) => ({
      ...occurrence,
      titleSnapshot: task.title,
      pointsSnapshot: task.points,
    })),
    remove: [],
  };
}
