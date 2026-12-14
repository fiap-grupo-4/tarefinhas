import type { BaseProps } from './common';
import type { IconButtonProps } from './actions';

export interface TabBarItem {
  key: string;
  label: string;
  iconName: string;
  badgeLabel?: string;
}

export interface TabBarProps extends BaseProps {
  items: TabBarItem[];
  activeKey: string;
  onChange: (key: string) => void;
  accessibilityLabel: string;
}

export interface TopBarProps extends BaseProps {
  title: string;
  onBack?: () => void;
  backLabel?: string;
  actions?: IconButtonProps[];
}

export interface ListItemProps extends BaseProps {
  title: string;
  description?: string;
  leadingIconName?: string;
  avatarName?: string;
  trailing?: 'chevron' | 'none';
  onPress?: () => void;
  accessibilityLabel?: string;
}
