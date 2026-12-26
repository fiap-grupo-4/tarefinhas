import type { ReactNode } from 'react';

export type SpaceToken = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export type PastelTone = 'lavender' | 'mint' | 'peach' | 'sky' | 'vanilla' | 'rose';

export type SurfaceTone = 'card' | 'page' | PastelTone;

export type FeedbackTone = 'success' | 'attention' | 'warning' | 'info' | 'danger';

export interface BaseProps {
  testID?: string;
}

export interface AccessibilityProps {
  accessibilityHint?: string;
}

export type AccessibleName =
  { label: string; accessibilityLabel?: string } | { label?: string; accessibilityLabel: string };

export interface ContainerProps extends BaseProps {
  children: ReactNode;
}

export interface FieldProps extends BaseProps, AccessibilityProps {
  label: string;
  disabled?: boolean;
  error?: string;
  helperText?: string;
  required?: boolean;
}
