/** Whole minutes since an ISO instant, never negative (clock skew between devices). */
export function minutesSince(isoTime: string, now: number = Date.now()): number {
  return Math.max(0, Math.floor((now - Date.parse(isoTime)) / 60_000));
}
