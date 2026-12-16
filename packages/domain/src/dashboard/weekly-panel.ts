import type { IsoDate } from '../shared';
import type { OccurrenceStatus } from '../tasks';

export interface DaySummary {
  day: IsoDate;
  done: number;
  pending: number;
  awaitingConfirmation: number;
  notDone: number;
}

const bucketOf: Record<OccurrenceStatus, keyof Omit<DaySummary, 'day'>> = {
  APPROVED: 'done',
  SUBMITTED: 'awaitingConfirmation',
  PENDING: 'pending',
  IN_PROGRESS: 'pending',
  RETURNED: 'pending',
  NOT_DONE: 'notDone',
};

export function summarizeWeek(
  days: readonly IsoDate[],
  occurrences: readonly { day: IsoDate; status: OccurrenceStatus }[],
): DaySummary[] {
  const summaries = new Map<IsoDate, DaySummary>(
    days.map((day) => [day, { day, done: 0, pending: 0, awaitingConfirmation: 0, notDone: 0 }]),
  );
  for (const occurrence of occurrences) {
    const summary = summaries.get(occurrence.day);
    if (summary) summary[bucketOf[occurrence.status]] += 1;
  }
  return [...summaries.values()];
}
