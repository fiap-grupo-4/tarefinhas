import type { IconName } from '@app/icons';
import type { FeedbackTone } from '@app/ui-contracts';

export const toneIcons: Record<FeedbackTone, IconName> = {
  success: 'circle-check',
  attention: 'bell',
  warning: 'triangle-alert',
  info: 'info',
  danger: 'circle-alert',
};

export const toneColorVar: Record<FeedbackTone, string> = {
  success: 'var(--color-feedback-success)',
  attention: 'var(--color-feedback-attention)',
  warning: 'var(--color-feedback-attention)',
  info: 'var(--color-feedback-info)',
  danger: 'var(--color-feedback-danger)',
};

export const toneSurfaceVar: Record<FeedbackTone, string> = {
  success: 'var(--color-feedback-successSurface)',
  attention: 'var(--color-feedback-attentionSurface)',
  warning: 'var(--color-feedback-attentionSurface)',
  info: 'var(--color-feedback-infoSurface)',
  danger: 'var(--color-surface-page)',
};
