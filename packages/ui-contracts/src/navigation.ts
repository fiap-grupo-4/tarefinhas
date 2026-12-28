import type { BaseProps } from './common';
import type { IconButtonProps } from './actions';

export interface TabBarItem {
  key: string;
  label: string;
  iconName: string;
  badgeLabel?: string;
  /** What the badge counts, for who cannot see where it sits. */
  badgeDescription?: string;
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

export interface SideNavItem {
  key: string;
  label: string;
  iconName: string;
  countLabel?: string;
  count?: number;
}

export interface SideNavGroup {
  key: string;
  label?: string;
  items: SideNavItem[];
}

export interface SideNavProps extends BaseProps {
  groups: SideNavGroup[];
  activeKey: string;
  onChange: (key: string) => void;
  accessibilityLabel: string;
}

export type WizardStepState = 'done' | 'current' | 'upcoming';

export interface WizardStep {
  id: string;
  label: string;
  state: WizardStepState;
  stateLabel?: string;
}

export interface WizardStepsProps extends BaseProps {
  steps: WizardStep[];
  accessibilityLabel: string;
}
