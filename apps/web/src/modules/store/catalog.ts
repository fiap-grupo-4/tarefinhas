import { t, type MessageKey } from '@app/i18n';
import { iconNames, type IconName } from '@app/icons';

export const rewardIcons = [
  'gift',
  'gamepad',
  'utensils',
  'tree-pine',
  'bike',
  'book-open',
  'music',
  'palette',
  'puzzle',
  'star',
  'sun',
  'trophy',
] as const satisfies readonly IconName[];

export const rewardIconLabels = Object.fromEntries(
  rewardIcons.map((icon) => [icon, t(`parents.rewards.iconNames.${icon}` as MessageKey)]),
);

/** Rewards made outside this screen may name an icon the set does not have. */
export const rewardIcon = (icon: string): IconName =>
  (iconNames as readonly string[]).includes(icon) ? (icon as IconName) : 'gift';

const TONES = ['lavender', 'vanilla', 'mint', 'sky', 'peach'] as const;

/** Keeps the same colour for the same icon; an icon from outside the set takes the first one. */
export const rewardTone = (icon: string) =>
  TONES[Math.max(0, (rewardIcons as readonly string[]).indexOf(icon)) % TONES.length]!;
