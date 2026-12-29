import type { DaySummary } from '@app/domain';
import { t } from '@app/i18n';
import { parseDay, weekdayLabel } from './calendar';

export interface WeekCell {
  day: string;
  weekday: string;
  dayNumber: number;
  isToday: boolean;
  isFuture: boolean;
  done: number;
  waiting: number;
  notDone: number;
}

/** The three states a parent sees per day, plus whether the day has not come yet. */
export function weekCells(days: DaySummary[], today: string): WeekCell[] {
  return days.map((summary) => ({
    day: summary.day,
    weekday: weekdayLabel(summary.day),
    dayNumber: parseDay(summary.day).getDate(),
    isToday: summary.day === today,
    isFuture: summary.day > today,
    done: summary.done,
    waiting: summary.awaitingConfirmation,
    notDone: summary.notDone,
  }));
}

export interface WeekTotals {
  done: number;
  pending: number;
  /** Pending counts for today when the week holds today; the whole week otherwise. */
  pendingScope: 'today' | 'week';
}

export function weekTotals(childrenDays: DaySummary[][], today: string): WeekTotals {
  const all = childrenDays.flat();
  const holdsToday = all.some((summary) => summary.day === today);
  const counted = holdsToday ? all.filter((summary) => summary.day === today) : all;
  return {
    done: sum(all.map((summary) => summary.done)),
    pending: sum(counted.map((summary) => summary.pending)),
    pendingScope: holdsToday ? 'today' : 'week',
  };
}

function sum(values: number[]) {
  return values.reduce((total, value) => total + value, 0);
}

/** One child's week in words, with the singular and the plural where they differ. */
export function weekSummaryLine(days: DaySummary[]): string {
  const done = sum(days.map((summary) => summary.done));
  const waiting = sum(days.map((summary) => summary.awaitingConfirmation));
  const notDone = sum(days.map((summary) => summary.notDone));
  return [
    done === 1
      ? t('parents.panel.childDoneOne')
      : t('parents.panel.childDoneMany', { count: done }),
    waiting === 1
      ? t('parents.panel.childWaitingOne')
      : t('parents.panel.childWaitingMany', { count: waiting }),
    notDone === 1
      ? t('parents.panel.childNotDoneOne')
      : t('parents.panel.childNotDoneMany', { count: notDone }),
  ].join(' · ');
}
