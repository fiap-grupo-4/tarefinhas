import type { IconName } from '@app/icons';
import type { FeedbackTone } from '@app/ui-contracts';

export const toneIcons: Record<FeedbackTone, IconName> = {
  success: 'check',
  attention: 'bell',
  warning: 'triangle-alert',
  info: 'info',
  danger: 'x',
};

export const toneColorVar: Record<FeedbackTone, string> = {
  success: 'var(--color-feedback-success)',
  attention: 'var(--color-feedback-attention)',
  warning: 'var(--color-feedback-attention)',
  info: 'var(--color-feedback-info)',
  danger: 'var(--color-feedback-danger)',
};
