import { addDays, businessRules, eachDay, startOfWeek, type IsoDate } from '../shared';
import type { Occurrence } from './occurrence';
import { occursOn } from './recurrence-schedule';
import type { Task } from './task';

export interface TaskAssignment {
  taskId: string;
  childId: string;
}

export type PlannedOccurrence = Omit<Occurrence, 'id'>;

export interface OccurrencePlanInput {
  tasks: readonly Task[];
  assignments: readonly TaskAssignment[];
  archivedChildIds?: ReadonlySet<string>;
  existing: readonly Pick<Occurrence, 'taskId' | 'childId' | 'day'>[];
  from: IsoDate;
  to: IsoDate;
}

export function generationWindow(today: IsoDate): { from: IsoDate; to: IsoDate } {
  const weekStart = startOfWeek(today);
  return {
    from: today,
    to: addDays(weekStart, businessRules.occurrenceGeneration.weeksAhead * 7 - 1),
  };
}

function occurrenceKey(taskId: string, childId: string, day: IsoDate): string {
  return `${taskId}:${childId}:${day}`;
}

export function planOccurrences(input: OccurrencePlanInput): PlannedOccurrence[] {
  const existing = new Set(
    input.existing.map((occurrence) =>
      occurrenceKey(occurrence.taskId, occurrence.childId, occurrence.day),
    ),
  );
  const tasks = new Map(
    input.tasks.filter((task) => !task.archived).map((task) => [task.id, task]),
  );
  const days = eachDay(input.from, input.to);
  const planned: PlannedOccurrence[] = [];

  for (const assignment of input.assignments) {
    const task = tasks.get(assignment.taskId);
    if (!task || input.archivedChildIds?.has(assignment.childId)) continue;
    for (const day of days) {
      const key = occurrenceKey(task.id, assignment.childId, day);
      if (!occursOn(task.recurrence, day) || existing.has(key)) continue;
      existing.add(key);
      planned.push({
        taskId: task.id,
        childId: assignment.childId,
        day,
        status: 'PENDING',
        position: 0,
        currentStep: 0,
        pointsSnapshot: task.points,
        titleSnapshot: task.title,
      });
    }
  }
  return planned;
}
