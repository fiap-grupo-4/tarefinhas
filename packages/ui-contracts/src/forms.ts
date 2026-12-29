import type { IconName } from '@app/icons';
import type { FieldProps } from './common';

export interface TextFieldProps extends FieldProps {
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  keyboardType?: 'default' | 'email' | 'numeric';
  secureTextEntry?: boolean;
}

export interface SelectOption<T extends string = string> {
  label: string;
  value: T;
}

export interface SelectProps<T extends string = string> extends FieldProps {
  value?: T;
  options: SelectOption<T>[];
  onValueChange: (value: T) => void;
}

export interface CheckboxProps extends FieldProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}

export interface SwitchProps extends FieldProps {
  value: boolean;
  onValueChange: (value: boolean) => void;
}

export interface SegmentedControlProps<T extends string = string> extends FieldProps {
  value: T;
  options: SelectOption<T>[];
  onValueChange: (value: T) => void;
}

export interface StepperProps extends FieldProps {
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onValueChange: (value: number) => void;
  /** Accessible names of the two buttons; the defaults are English. */
  increaseLabel?: string;
  decreaseLabel?: string;
}

export interface TimeFieldProps extends FieldProps {
  value?: string;
  onValueChange: (value: string) => void;
}

export interface IconPickerProps extends FieldProps {
  value?: IconName;
  options: IconName[];
  onValueChange: (value: IconName) => void;
}
