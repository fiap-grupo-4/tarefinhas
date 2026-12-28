import type { DaySummary } from '@app/domain';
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

export function weekTotals(childrenDays: DaySummary[][], today: string) {
  const all = childrenDays.flat();
  return {
    done: sum(all.map((summary) => summary.done)),
    pendingToday: sum(
      all.filter((summary) => summary.day === today).map((summary) => summary.pending),
    ),
  };
}

function sum(values: number[]) {
  return values.reduce((total, value) => total + value, 0);
}

export function childSummary(days: DaySummary[]) {
  return {
    done: sum(days.map((summary) => summary.done)),
    waiting: sum(days.map((summary) => summary.awaitingConfirmation)),
    notDone: sum(days.map((summary) => summary.notDone)),
  };
}
