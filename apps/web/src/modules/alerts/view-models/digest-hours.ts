import { t } from '@app/i18n';

export interface HourOption {
  value: string;
  label: string;
}

/** The digest job runs on full hours only, so these are the hours the guardian can pick. */
const suggestedHours = ['07:00', '12:00', '18:00', '20:00'];

/** Select value that stands for "no digest"; the API takes `null` for it. */
export const digestOff = 'off';

/** The hour as the selector shows it: "18h". */
export const hourLabel = (hour: string) => `${Number(hour.slice(0, 2))}h`;

function hourOption(hour: string): HourOption {
  return { value: hour, label: hourLabel(hour) };
}

/** A saved hour outside the suggestions stays selectable, so it never shows as a blank choice. */
export function digestHourOptions(savedHour: string | null): HourOption[] {
  const hours =
    savedHour && !suggestedHours.includes(savedHour)
      ? [...suggestedHours, savedHour].sort()
      : suggestedHours;
  return [...hours.map(hourOption), { value: digestOff, label: t('parents.alerts.digestOff') }];
}

export const selectValueOf = (savedHour: string | null) => savedHour ?? digestOff;

export const digestTimeOf = (selected: string) => (selected === digestOff ? null : selected);
