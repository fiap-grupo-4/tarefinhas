import { DomainError, fail, ok, type Result } from '../shared';

export interface DailyDigestInput {
  pendingConfirmations: number;
  redemptionsToDeliver: number;
  upcomingSchoolEvents: readonly { title: string; day: string; childNickname: string }[];
}

export type DailyDigest = DailyDigestInput;

export function buildDailyDigest(input: DailyDigestInput): DailyDigest | null {
  const hasContent =
    input.pendingConfirmations > 0 ||
    input.redemptionsToDeliver > 0 ||
    input.upcomingSchoolEvents.length > 0;
  return hasContent ? { ...input, upcomingSchoolEvents: [...input.upcomingSchoolEvents] } : null;
}

export function localHourIn(timezone: string, instant: Date): number {
  const hour = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    hour: '2-digit',
    hourCycle: 'h23',
  }).format(instant);
  return Number(hour);
}

export function localDateIn(timezone: string, instant: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(instant);
}

export function isDigestDue(digestTime: string | undefined, localHour: number): boolean {
  return digestTime !== undefined && Number(digestTime.slice(0, 2)) === localHour;
}

/** Wall-clock time (HH:MM) in the given timezone. */
export function localTimeIn(timezone: string, instant: Date): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: timezone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(instant);
}

/** The digest job runs hourly, so only full hours can be honoured. `null` turns it off. */
export function validateDigestTime(input: unknown): Result<string | null, DomainError> {
  return input === null || (typeof input === 'string' && /^([01]\d|2[0-3]):00$/.test(input))
    ? ok(input)
    : fail(new DomainError('INVALID_DIGEST_TIME', 'Digest time must be a full hour or null'));
}
