import { defaultFamilyTimezone, localDateIn, type IsoDate } from '@app/domain';

/** The families have no setting for their timezone yet, so all of them use the default. */
export const familyTimezone = defaultFamilyTimezone;

export const familyToday = () => localDateIn(familyTimezone, new Date());

// An event day is a calendar date, not an instant: it is formatted in UTC so it cannot shift.
const format = (options: Intl.DateTimeFormatOptions) => {
  const formatter = new Intl.DateTimeFormat('pt-BR', { ...options, timeZone: 'UTC' });
  return (day: IsoDate) => formatter.format(new Date(`${day}T00:00:00Z`));
};

export const formatDay = format({ weekday: 'long', day: 'numeric', month: 'long' });
export const formatShortDay = format({ day: 'numeric', month: 'long' });
