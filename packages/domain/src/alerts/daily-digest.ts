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
