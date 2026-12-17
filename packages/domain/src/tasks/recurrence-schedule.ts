import { weekdayOf, type IsoDate } from '../shared';
import type { Recurrence } from './recurrence';

type RecurrenceOf<T extends Recurrence['type']> = Extract<Recurrence, { type: T }>;

type RecurrenceStrategies = {
  [K in Recurrence['type']]: (recurrence: RecurrenceOf<K>, day: IsoDate) => boolean;
};

const strategies: RecurrenceStrategies = {
  ONCE: (recurrence, day) => recurrence.date === day,
  DAILY: () => true,
  WEEKDAYS: (recurrence, day) => recurrence.days.includes(weekdayOf(day)),
  WEEKLY: (recurrence, day) => recurrence.weekday === weekdayOf(day),
};

export function occursOn(recurrence: Recurrence, day: IsoDate): boolean {
  const strategy = strategies[recurrence.type] as (value: Recurrence, date: IsoDate) => boolean;
  return strategy(recurrence, day);
}
