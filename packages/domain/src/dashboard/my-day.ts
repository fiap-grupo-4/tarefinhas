import { isOpenOccurrence, periods, type OccurrenceStatus, type Period } from '../tasks';

export interface MyDayOccurrenceItem {
  kind: 'OCCURRENCE';
  id: string;
  period: Period;
  scheduledTime?: string | undefined;
  position: number;
  status: OccurrenceStatus;
  title: string;
}

export interface MyDaySchoolEventItem {
  kind: 'SCHOOL_EVENT';
  id: string;
  period: Period;
  scheduledTime?: string | undefined;
  title: string;
}

export type MyDayItem = MyDayOccurrenceItem | MyDaySchoolEventItem;

export type MyDayFocus =
  | { type: 'HIGHLIGHT'; item: MyDayOccurrenceItem }
  | { type: 'PAUSE'; next: MyDayOccurrenceItem }
  | { type: 'CELEBRATION' };

function compareItems(a: MyDayItem, b: MyDayItem): number {
  const positionA = a.kind === 'OCCURRENCE' ? a.position : 0;
  const positionB = b.kind === 'OCCURRENCE' ? b.position : 0;
  if (positionA !== positionB) return positionA - positionB;
  return (a.scheduledTime ?? '').localeCompare(b.scheduledTime ?? '');
}

export function groupByPeriod<T extends MyDayItem>(items: readonly T[]): Record<Period, T[]> {
  const groups = { MORNING: [], AFTERNOON: [], NIGHT: [] } as Record<Period, T[]>;
  for (const item of items) groups[item.period].push(item);
  for (const period of periods) groups[period].sort(compareItems);
  return groups;
}

export function selectFocus(items: readonly MyDayItem[], currentPeriod: Period): MyDayFocus {
  const groups = groupByPeriod(items);
  const currentIndex = periods.indexOf(currentPeriod);
  const openIn = (period: Period) =>
    groups[period].find(
      (item): item is MyDayOccurrenceItem =>
        item.kind === 'OCCURRENCE' && isOpenOccurrence(item.status),
    );

  const highlight = openIn(currentPeriod);
  if (highlight) return { type: 'HIGHLIGHT', item: highlight };
  for (const period of periods.slice(currentIndex + 1)) {
    const next = openIn(period);
    if (next) return { type: 'PAUSE', next };
  }
  return { type: 'CELEBRATION' };
}
