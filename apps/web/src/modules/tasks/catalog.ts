import {
  confirmationLevels,
  periods,
  supportLevels,
  type Period,
  type Recurrence,
} from '@app/domain';
import { t, type MessageKey } from '@app/i18n';
import { iconNames, type IconName } from '@app/icons';
import type { TaskFormErrorCode } from './task-form';

interface Option<T extends string> {
  value: T;
  label: string;
}

export const taskIcons = [
  'backpack',
  'book-open',
  'notebook-pen',
  'bed-double',
  'shower-head',
  'shirt',
  'utensils',
  'sun',
] satisfies IconName[];

export const taskIconLabels: Partial<Record<IconName, string>> = Object.fromEntries(
  taskIcons.map((icon) => [icon, t(`parents.tasks.iconNames.${icon}` as MessageKey)]),
);

export const recurrenceOptions: Option<Recurrence['type']>[] = [
  { value: 'ONCE', label: t('parents.tasks.once') },
  { value: 'DAILY', label: t('parents.tasks.weekly') },
  { value: 'WEEKDAYS', label: t('parents.tasks.weekdays') },
  { value: 'WEEKLY', label: t('parents.tasks.everyWeek') },
];

export const timingOptions: Option<Period | 'EXACT'>[] = [
  ...periods.map((period) => ({
    value: period,
    label: t(`parents.tasks.periods.${period}` as MessageKey),
  })),
  { value: 'EXACT', label: t('parents.tasks.exactTime') },
];

export const supportOptions = supportLevels.map((value) => ({
  value,
  label: t(
    value === 'FULL'
      ? 'parents.tasks.supportFull'
      : value === 'MILESTONES'
        ? 'parents.tasks.supportMilestones'
        : 'parents.tasks.supportTask',
  ),
}));

export const confirmationOptions = confirmationLevels.map((value) => ({
  value,
  label: t(
    value === 'TRUST'
      ? 'parents.tasks.trust'
      : value === 'GUARDIAN'
        ? 'parents.tasks.guardian'
        : 'parents.tasks.evidence',
  ),
}));

export const weekdayOptions = [0, 1, 2, 3, 4, 5, 6].map((day) => ({
  value: day,
  short: t(`parents.tasks.weekdayShort.${day}` as MessageKey),
  long: t(`parents.tasks.weekdayLong.${day}` as MessageKey),
}));

export const choiceOptions: Option<'NONE' | 'FREE_ORDER' | 'GROUP'>[] = [
  { value: 'NONE', label: t('parents.tasks.none') },
  { value: 'FREE_ORDER', label: t('parents.tasks.freeOrder') },
  { value: 'GROUP', label: t('parents.tasks.choiceGroupShort') },
];

export const MAX_POINTS = 100;
export const POINTS_STEP = 5;

export const errorMessages: Record<TaskFormErrorCode, string> = {
  titleRequired: t('parents.tasks.titleRequired'),
  titleTooLong: t('parents.tasks.titleTooLong'),
  iconRequired: t('parents.tasks.iconRequired'),
  categoryRequired: t('parents.tasks.categoryRequired'),
  childrenRequired: t('parents.tasks.childrenRequired'),
  dateInvalid: t('parents.tasks.dateInvalid'),
  datePast: t('parents.tasks.datePast'),
  daysRequired: t('parents.tasks.daysRequired'),
  timeMissing: t('parents.tasks.timeMissing'),
  timerInvalid: t('parents.tasks.timerInvalid'),
  stepRequired: t('parents.tasks.stepRequired'),
  groupTitleRequired: t('parents.tasks.groupTitleRequired'),
  groupMembersRequired: t('parents.tasks.groupMembersRequired'),
};

/** Stored icons outside the picker's set must not reach `Icon`, which cannot draw them. */
export function iconFor(name: string): IconName {
  return (iconNames as readonly string[]).includes(name) ? (name as IconName) : 'sparkles';
}
