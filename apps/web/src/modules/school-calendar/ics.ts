import { addDays, localDateIn, localTimeIn, schoolEventSchema } from '@app/domain';

/**
 * A small reader of iCalendar (RFC 5545) files. The file is untrusted, so every step is linear
 * and nothing in it is followed or interpreted beyond the date, the time and the title.
 */

export const ICS_LIMITS = { bytes: 1_000_000, events: 500 };

export interface IcsEvent {
  title: string;
  day: string;
  startTime?: string;
  /** The agenda keeps one day per event: only the first one is imported. */
  multiDay: boolean;
}

export type IcsSkipReason = 'RECURRENCE' | 'TIMEZONE' | 'DATE' | 'CANCELLED' | 'TITLE';

export type IcsResult =
  | { ok: true; events: IcsEvent[]; skipped: { title: string; reason: IcsSkipReason }[] }
  | { ok: false; reason: 'NOT_CALENDAR' | 'NO_EVENTS' | 'TOO_LARGE' };

interface Property {
  value: string;
  params: Map<string, string>;
}

type Component = Map<string, Property>;

type Moment = { day: string; time?: string };

const TITLE_LENGTH = schoolEventSchema.shape.title.maxLength ?? 80;

function unfold(text: string): string[] {
  const lines: string[][] = [];
  for (const line of text.split(/\r\n|\r|\n/)) {
    const continuation = line.startsWith(' ') || line.startsWith('\t');
    if (continuation) lines.at(-1)?.push(line.slice(1));
    else if (line) lines.push([line]);
  }
  return lines.map((parts) => parts.join(''));
}

/** Splits at `separator`, except inside a quoted parameter value. */
function splitOutsideQuotes(text: string, separator: string, limit = Infinity): string[] {
  const parts: string[] = [];
  let quoted = false;
  let from = 0;
  for (let index = 0; index < text.length && parts.length < limit; index += 1) {
    if (text[index] === '"') quoted = !quoted;
    else if (!quoted && text[index] === separator) {
      parts.push(text.slice(from, index));
      from = index + 1;
    }
  }
  parts.push(text.slice(from));
  return parts;
}

function parseProperty(line: string): [string, Property] | undefined {
  const [head, value] = splitOutsideQuotes(line, ':', 1);
  if (head === undefined || value === undefined) return undefined;
  const [name = '', ...params] = splitOutsideQuotes(head, ';');
  const entries = params.map((param): [string, string] => {
    const equals = param.indexOf('=');
    const key = param.slice(0, equals).toUpperCase();
    return [key, param.slice(equals + 1).replaceAll('"', '')];
  });
  return [name.toUpperCase(), { value, params: new Map(entries) }];
}

/** The properties of each event, leaving out what is nested in it, such as alarms. */
function readEvents(lines: string[]): Component[] {
  const events: Component[] = [];
  let current: Component | undefined;
  let nested = 0;
  for (const line of lines) {
    const property = parseProperty(line);
    if (!property) continue;
    const [name, { value }] = property;
    const component = value.trim().toUpperCase();
    if (name === 'BEGIN') {
      if (current) nested += 1;
      else if (component === 'VEVENT') current = new Map();
    } else if (name === 'END') {
      if (nested > 0) nested -= 1;
      else if (current && component === 'VEVENT') {
        events.push(current);
        current = undefined;
      }
    } else if (current && nested === 0) {
      current.set(name, property[1]);
    }
  }
  return events;
}

function unescapeText(value: string): string {
  return value.replace(/\\([\\;,nN])/g, (_, escaped: string) =>
    escaped.toLowerCase() === 'n' ? '\n' : escaped,
  );
}

function titleOf(event: Component): string {
  const summary = unescapeText(event.get('SUMMARY')?.value ?? '');
  return summary.replace(/\s+/g, ' ').trim().slice(0, TITLE_LENGTH).trim();
}

/** The instant at which the clocks of `timezone` show the given reading. */
function instantOf(day: string, time: string, timezone: string): Date {
  const wall = Date.parse(`${day}T${time}:00Z`);
  const offsetAt = (instant: number) => {
    const at = new Date(instant);
    return Date.parse(`${localDateIn(timezone, at)}T${localTimeIn(timezone, at)}:00Z`) - instant;
  };
  return new Date(wall - offsetAt(wall - offsetAt(wall)));
}

function isKnownTimezone(timezone: string) {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: timezone });
    return true;
  } catch {
    return false;
  }
}

function isRealDay(day: string) {
  const parsed = new Date(`${day}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(day);
}

const DATE_VALUE = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})\d{2}(Z?))?$/;

/** The day and time of a DTSTART or DTEND in the calendar of the family. */
function readMoment(
  { value, params }: Property,
  familyZone: string,
): Moment | 'DATE' | 'TIMEZONE' {
  const match = DATE_VALUE.exec(value.trim());
  if (!match) return 'DATE';
  const [, year, month, date, hour, minute, utc] = match;
  const day = `${year}-${month}-${date}`;
  if (!isRealDay(day)) return 'DATE';
  if (hour === undefined) return { day };
  if (Number(hour) > 23 || Number(minute) > 59) return 'DATE';
  const time = `${hour}:${minute}`;
  const sourceZone = utc ? 'UTC' : params.get('TZID');
  if (sourceZone === undefined) return { day, time };
  if (!isKnownTimezone(sourceZone)) return 'TIMEZONE';
  const instant = instantOf(day, time, sourceZone);
  return { day: localDateIn(familyZone, instant), time: localTimeIn(familyZone, instant) };
}

function spansDays(start: Moment, end: Moment | undefined) {
  if (!end) return false;
  // The end of an all-day event is the day after its last one.
  return end.day > (start.time ? start.day : addDays(start.day, 1));
}

function readEvent(event: Component, familyZone: string): IcsEvent | IcsSkipReason {
  if (event.get('STATUS')?.value.trim().toUpperCase() === 'CANCELLED') return 'CANCELLED';
  if (['RRULE', 'RDATE', 'RECURRENCE-ID'].some((name) => event.has(name))) return 'RECURRENCE';
  const title = titleOf(event);
  if (!title) return 'TITLE';
  const startProperty = event.get('DTSTART');
  if (!startProperty) return 'DATE';
  const start = readMoment(startProperty, familyZone);
  if (typeof start === 'string') return start;
  const endProperty = event.get('DTEND');
  const end = endProperty ? readMoment(endProperty, familyZone) : undefined;
  return {
    title,
    day: start.day,
    ...(start.time ? { startTime: start.time } : {}),
    multiDay: spansDays(start, typeof end === 'string' ? undefined : end),
  };
}

export function parseIcs(text: string, familyZone: string): IcsResult {
  if (text.length > ICS_LIMITS.bytes) return { ok: false, reason: 'TOO_LARGE' };
  const lines = unfold(text.replace(/^\uFEFF/, ''));
  if (lines[0]?.trim().toUpperCase() !== 'BEGIN:VCALENDAR') {
    return { ok: false, reason: 'NOT_CALENDAR' };
  }
  const components = readEvents(lines);
  if (components.length === 0) return { ok: false, reason: 'NO_EVENTS' };
  if (components.length > ICS_LIMITS.events) return { ok: false, reason: 'TOO_LARGE' };

  const events = new Map<string, IcsEvent>();
  const skipped: { title: string; reason: IcsSkipReason }[] = [];
  for (const component of components) {
    const read = readEvent(component, familyZone);
    if (typeof read === 'string') skipped.push({ title: titleOf(component), reason: read });
    else events.set(JSON.stringify([read.title, read.day, read.startTime]), read);
  }
  return { ok: true, events: [...events.values()], skipped };
}
