import type { ReactNode } from 'react';
import type { BaseProps, FeedbackTone } from './common';
import type { MascotPose } from './domain';

export interface ToastProps extends BaseProps {
  message: string;
  tone: FeedbackTone;
  iconName?: string;
  actionLabel?: string;
  onAction?: () => void;
  onDismiss?: () => void;
  durationMs?: number;
}

export interface ToastViewportProps extends BaseProps {
  children?: ReactNode;
}

export interface BannerProps extends BaseProps {
  title?: string;
  message: string;
  tone: FeedbackTone;
  iconName?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export interface DialogAction {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary';
  disabled?: boolean;
  /** The action is running. */
  busy?: boolean;
}

export interface DialogProps extends BaseProps {
  open: boolean;
  title: string;
  description?: string;
  children?: ReactNode;
  onClose: () => void;
  closeLabel: string;
  primaryAction?: DialogAction;
  secondaryAction?: DialogAction;
}

export interface ProgressBarProps extends BaseProps {
  value: number;
  max: number;
  label: string;
  valueText?: string;
}

export interface SkeletonProps extends BaseProps {
  shape: 'text' | 'rect' | 'circle';
  width?: string | number;
  height?: string | number;
}

export interface EmptyStateProps extends BaseProps {
  title: string;
  description?: string;
  iconName?: string;
  mascotPose?: MascotPose;
  actionLabel?: string;
  onAction?: () => void;
}

export interface ErrorStateProps extends BaseProps {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}
