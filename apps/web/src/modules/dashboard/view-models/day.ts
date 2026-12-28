import { t } from '@app/i18n';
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

/** The day's states in words, with the singular and the plural where they differ. */
export function dayStateLine(states: ReturnType<typeof countDayStates>): string {
  return [
    states.approved === 1
      ? t('parents.day.approvedOne')
      : t('parents.day.approvedMany', { count: states.approved }),
    states.waiting === 1
      ? t('parents.day.waitingOne')
      : t('parents.day.waitingMany', { count: states.waiting }),
    states.pending === 1
      ? t('parents.day.pendingOne')
      : t('parents.day.pendingMany', { count: states.pending }),
    states.notDone === 1
      ? t('parents.day.notDoneOne')
      : t('parents.day.notDoneMany', { count: states.notDone }),
  ].join(' · ');
}
