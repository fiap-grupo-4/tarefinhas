import { t, type MessageKey } from '@app/i18n';
import type { IconName } from '@app/icons';

export const avatarIcons = ['star', 'sun', 'moon', 'flower', 'cat', 'dog'] satisfies IconName[];

export const avatarLabels: Partial<Record<IconName, string>> = Object.fromEntries(
  avatarIcons.map((icon) => [icon, t(`parents.children.avatars.${icon}`)]),
);

const schoolStages = [
  'PRESCHOOL',
  'ELEMENTARY_1',
  'ELEMENTARY_2',
  'ELEMENTARY_3',
  'HIGH_SCHOOL',
] as const;

export const schoolStageOptions = schoolStages.map((value) => ({
  value: value as string,
  label: t(`parents.children.stages.${value}` as MessageKey),
}));

export const schoolStageLabel = (stage: string) =>
  schoolStageOptions.find((option) => option.value === stage)?.label;
