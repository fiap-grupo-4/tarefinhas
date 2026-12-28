import type { Preferences, QuietHours, SupportLevel } from '@app/domain';
import { supportLevels } from '@app/domain';
import { t, type MessageKey } from '@app/i18n';

/** Where the quiet window starts when the guardian first turns it on: night to morning. */
export const QUIET_HOURS_DEFAULT: QuietHours = { start: '20:00', end: '07:00' };

const supportKeys: Record<SupportLevel, MessageKey> = {
  FULL: 'parents.settings.supportFull',
  MILESTONES: 'parents.settings.supportMilestones',
  TASK_ONLY: 'parents.settings.supportTaskOnly',
};

export const supportOptions = () =>
  supportLevels.map((level) => ({ value: level, label: t(supportKeys[level]) }));

export function withQuietHours(current: QuietHours, change: Partial<QuietHours>): QuietHours {
  return { ...current, ...change };
}

/** Start and end may not be equal: the quiet window would be empty or cover the whole day. */
export function quietHoursError(quiet: QuietHours | null): string | undefined {
  return quiet && quiet.start === quiet.end ? t('parents.settings.quietSame') : undefined;
}

export function isSamePreferences(left: Preferences, right: Preferences): boolean {
  const quiet = (value: QuietHours | null) => (value ? `${value.start}-${value.end}` : 'off');
  return (
    left.theme === right.theme &&
    left.contrast === right.contrast &&
    left.fontFamily === right.fontFamily &&
    left.fontLevel === right.fontLevel &&
    left.complexity === right.complexity &&
    left.reducedMotion === right.reducedMotion &&
    left.sounds === right.sounds &&
    left.readAloud === right.readAloud &&
    left.hideClock === right.hideClock &&
    left.defaultSupport === right.defaultSupport &&
    quiet(left.quietHours) === quiet(right.quietHours)
  );
}
