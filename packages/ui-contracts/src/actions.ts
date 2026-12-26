import type { IconName } from '@app/icons';
import type { AccessibleName, AccessibilityProps, BaseProps } from './common';

export type ButtonVariant = 'primary' | 'secondary' | 'quiet' | 'danger';
export type ButtonSize = 'default' | 'large';

export type ButtonProps = BaseProps &
  AccessibilityProps &
  AccessibleName & {
    onPress: () => void;
    variant?: ButtonVariant;
    size?: ButtonSize;
    iconName?: IconName;
    loading?: boolean;
    disabled?: boolean;
  };

export interface IconButtonProps extends BaseProps, AccessibilityProps {
  accessibilityLabel: string;
  iconName: IconName;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
}

export interface HelpButtonProps extends BaseProps, AccessibilityProps {
  label?: string;
  onPress: () => void;
  disabled?: boolean;
}

export interface ListenButtonProps extends BaseProps, AccessibilityProps {
  accessibilityLabel: string;
  onPress: () => void;
  disabled?: boolean;
}
