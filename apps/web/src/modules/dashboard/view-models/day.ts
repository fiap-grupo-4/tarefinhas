import type { MyDayEntry } from '@app/application';
import { addDays, groupByPeriod, type Period, type SchoolEventType } from '@app/domain';

export type DayOccurrence = Extract<MyDayEntry, { kind: 'OCCURRENCE' }>;
export type DayEvent = Extract<MyDayEntry, { kind: 'SCHOOL_EVENT' }>;

export const schoolEventKindKeys = {
  EXAM: 'parents.agenda.exam',
  ASSIGNMENT: 'parents.agenda.delivery',
  EVENT: 'parents.agenda.event',
} as const satisfies Record<SchoolEventType, string>;

/** Every entry of the day, whatever its period; the view groups them by period. */
export function allDayEntries(periods: Record<Period, MyDayEntry[]>): MyDayEntry[] {
  return Object.values(periods).flat();
}

export function dayOccurrences(entries: MyDayEntry[]): Record<Period, DayOccurrence[]> {
  return groupByPeriod(
    entries.filter((entry): entry is DayOccurrence => entry.kind === 'OCCURRENCE'),
  );
}

export function dayEvents(entries: MyDayEntry[]): DayEvent[] {
  return entries.filter((entry): entry is DayEvent => entry.kind === 'SCHOOL_EVENT');
}

export function shiftDay(day: string, days: number): string {
  return addDays(day, days);
}

/** The day screen of one child: the link every panel cell points to. */
export function dayPath(day: string, childId: string): string {
  return `/painel/${day}?crianca=${childId}`;
}

/** Open tasks are the ones still to do, returned ones included: they came back to "Meu dia". */
export function countDayStates(occurrences: DayOccurrence[]) {
  const countOf = (statuses: DayOccurrence['status'][]) =>
    occurrences.filter((item) => statuses.includes(item.status)).length;
  return {
    approved: countOf(['APPROVED']),
    waiting: countOf(['SUBMITTED']),
    pending: countOf(['PENDING', 'IN_PROGRESS', 'RETURNED']),
    notDone: countOf(['NOT_DONE']),
  };
}
