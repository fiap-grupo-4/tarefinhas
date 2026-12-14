import type { IconName } from '@app/icons';
import type { OccurrenceStatusView, PeriodView } from '@app/ui-contracts';

export const statusVisuals: Record<OccurrenceStatusView, { icon: IconName; colorVar: string }> = {
  PENDING: { icon: 'clock', colorVar: 'var(--color-text-muted)' },
  IN_PROGRESS: { icon: 'play', colorVar: 'var(--color-feedback-attention)' },
  SUBMITTED: { icon: 'send', colorVar: 'var(--color-feedback-info)' },
  APPROVED: { icon: 'check-check', colorVar: 'var(--color-feedback-success)' },
  RETURNED: { icon: 'triangle-alert', colorVar: 'var(--color-feedback-attention)' },
  NOT_DONE: { icon: 'x', colorVar: 'var(--color-feedback-danger)' },
};

export const periodVisuals: Record<PeriodView, { icon: IconName; colorVar: string }> = {
  MORNING: { icon: 'sunrise', colorVar: 'var(--color-period-morning)' },
  AFTERNOON: { icon: 'sun', colorVar: 'var(--color-period-afternoon)' },
  NIGHT: { icon: 'moon', colorVar: 'var(--color-period-night)' },
};
