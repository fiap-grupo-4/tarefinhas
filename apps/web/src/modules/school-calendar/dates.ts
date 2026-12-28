import { addDays, defaultFamilyTimezone, localDateIn, type IsoDate } from '@app/domain';
import { t } from '@app/i18n';

/** The families have no setting for their timezone yet, so all of them use the default. */
export const familyTimezone = defaultFamilyTimezone;

export const familyToday = () => localDateIn(familyTimezone, new Date());

// An event day is a calendar date, not an instant: it is formatted in UTC so it cannot shift.
const format = (options: Intl.DateTimeFormatOptions) => {
  const formatter = new Intl.DateTimeFormat('pt-BR', { ...options, timeZone: 'UTC' });
  return (day: IsoDate) => formatter.format(new Date(`${day}T00:00:00Z`));
};

const abbreviatedDay = format({ weekday: 'short', day: 'numeric', month: 'short' });
export const formatDayHeading = (day: IsoDate) => abbreviatedDay(day).replaceAll('.', '');
export const formatShortDay = format({ day: 'numeric', month: 'long' });

export const formatWeek = (weekStart: IsoDate) =>
  t('parents.agenda.weekRange', {
    from: formatShortDay(weekStart),
    to: formatShortDay(addDays(weekStart, 6)),
  });
