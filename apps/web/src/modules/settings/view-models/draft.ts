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

function sameValue(left: unknown, right: unknown): boolean {
  return JSON.stringify(left) === JSON.stringify(right);
}

/** The fields the guardian really changed: a value equal to the saved one is not a change. */
export function changedFields(
  changes: Partial<Preferences>,
  saved: Preferences,
): Partial<Preferences> {
  return Object.fromEntries(
    Object.entries(changes).filter(
      ([field, value]) => !sameValue(value, saved[field as keyof Preferences]),
    ),
  ) as Partial<Preferences>;
}
