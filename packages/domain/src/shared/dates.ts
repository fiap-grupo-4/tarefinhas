export type IsoDate = string;

const isoDatePattern = /^\d{4}-\d{2}-\d{2}$/;

function toUtcDate(date: IsoDate): Date {
  if (!isoDatePattern.test(date)) throw new RangeError(`Invalid ISO date: ${date}`);
  return new Date(`${date}T00:00:00.000Z`);
}

export function addDays(date: IsoDate, days: number): IsoDate {
  const value = toUtcDate(date);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

export function weekdayOf(date: IsoDate): number {
  return toUtcDate(date).getUTCDay();
}

export function startOfWeek(date: IsoDate): IsoDate {
  return addDays(date, -weekdayOf(date));
}

export function eachDay(from: IsoDate, to: IsoDate): IsoDate[] {
  const days: IsoDate[] = [];
  for (let day = from; day <= to; day = addDays(day, 1)) days.push(day);
  return days;
}

export function isDigitString(value: string, length: number): boolean {
  return value.length === length && /^\d+$/.test(value);
}

export function addMinutes(instant: Date, minutes: number): Date {
  return new Date(instant.getTime() + minutes * 60_000);
}
