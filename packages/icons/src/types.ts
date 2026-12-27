import type { IconName } from './names';

export interface IconProps {
  name: IconName;
  size?: 18 | 20 | 24 | 32 | 64 | 96;
  color?: string;
  accessibilityLabel?: string;
  testID?: string;
}
