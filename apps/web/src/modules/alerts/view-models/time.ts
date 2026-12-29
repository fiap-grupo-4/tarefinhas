import { t } from '@app/i18n';

/** Whole minutes since an ISO instant, never negative (clock skew between devices). */
export function minutesSince(isoTime: string, now: number = Date.now()): number {
  return Math.max(0, Math.floor((now - Date.parse(isoTime)) / 60_000));
}

/** "agora" for this minute, otherwise the minutes passed. */
export function timeAgo(isoTime: string, now: number = Date.now()): string {
  const minutes = minutesSince(isoTime, now);
  return minutes === 0 ? t('parents.help.now') : t('parents.help.when', { minutes });
}
