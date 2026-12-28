import type { IsoDate } from '../shared';
import type { Occurrence } from './occurrence';
import { occursOn } from './recurrence-schedule';
import type { Task } from './task';

export interface OccurrenceChangePlan {
  update: Occurrence[];
  remove: string[];
}

function isFutureNotStarted(occurrence: Occurrence, today: IsoDate): boolean {
  return occurrence.status === 'PENDING' && occurrence.day >= today && occurrence.currentStep === 0;
}

/**
 * A pending occurrence stays only while the task still produces it: its recurrence still fits the
 * day and its child is still assigned. Started, completed and past occurrences are never reshaped.
 */
function stillProduced(
  task: Task,
  occurrence: Occurrence,
  assignedChildIds: readonly string[],
): boolean {
  return assignedChildIds.includes(occurrence.childId) && occursOn(task.recurrence, occurrence.day);
}

export function applyTaskChangeToOccurrences(
  task: Task,
  occurrences: readonly Occurrence[],
  today: IsoDate,
  assignedChildIds: readonly string[],
): OccurrenceChangePlan {
  const affected = occurrences.filter(
    (occurrence) => occurrence.taskId === task.id && isFutureNotStarted(occurrence, today),
  );
  if (task.archived) return { update: [], remove: affected.map((occurrence) => occurrence.id) };
  const kept = affected.filter((occurrence) => stillProduced(task, occurrence, assignedChildIds));
  return {
    update: kept.map((occurrence) => ({
      ...occurrence,
      titleSnapshot: task.title,
      pointsSnapshot: task.points,
    })),
    remove: affected
      .filter((occurrence) => !kept.includes(occurrence))
      .map((occurrence) => occurrence.id),
  };
}
