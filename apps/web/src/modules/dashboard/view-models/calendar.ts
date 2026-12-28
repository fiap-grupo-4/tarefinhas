import { t } from '@app/i18n';

const pad = (value: number) => String(value).padStart(2, '0');

const weekdayAndDate = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'long',
  day: 'numeric',
  month: '2-digit',
});
const monthShort = new Intl.DateTimeFormat('pt-BR', { month: 'short' });
const weekdayShort = new Intl.DateTimeFormat('pt-BR', { weekday: 'short' });
const clock = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' });

/** A day of the family's calendar, `YYYY-MM-DD`. */
export function localDay(now: Date): string {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Local midnight of an ISO day: formatting it reads the same day back, whatever the zone. */
export function parseDay(day: string): Date {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year as number, (month as number) - 1, date);
}

export function dayLabel(day: string): string {
  return weekdayAndDate.format(parseDay(day));
}

export function weekdayLabel(day: string): string {
  return weekdayShort.format(parseDay(day)).replace('.', '');
}

/** Compact on purpose: the week header has to fit 320 px. */
function shortDate(day: string): string {
  const date = parseDay(day);
  return `${date.getDate()} ${monthShort.format(date).replace('.', '')}`;
}

export function weekRangeLabel(from: string, to: string): string {
  return t('parents.panel.weekRange', { from: shortDate(from), to: shortDate(to) });
}

export function minutesSince(instant: string, now: Date): number {
  return Math.max(1, Math.round((now.getTime() - Date.parse(instant)) / 60_000));
}

/** The time of an instant on this device, `HH:MM`. */
export function timeOf(instant: string): string {
  return clock.format(new Date(instant));
}

/** A real calendar day in `YYYY-MM-DD`, so that a bad URL is not sent to the use cases. */
export function isIsoDay(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  // A year far from the present breaks the week arithmetic at its ends, and no family lives there.
  const year = Number(value.slice(0, 4));
  if (year < 1900 || year > 2100) return false;
  const date = parseDay(value);
  return localDay(date) === value;
}
