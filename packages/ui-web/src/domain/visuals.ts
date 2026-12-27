import type { IconName } from '@app/icons';
import type { OccurrenceStatusView, PeriodView } from '@app/ui-contracts';

interface Visual {
  icon: IconName;
  colorVar: string;
  surfaceVar: string;
}

export const statusVisuals: Record<OccurrenceStatusView, Visual> = {
  PENDING: {
    icon: 'clock',
    colorVar: 'var(--color-text-muted)',
    surfaceVar: 'var(--color-surface-pastel-lavender)',
  },
  IN_PROGRESS: {
    icon: 'play',
    colorVar: 'var(--color-feedback-attention)',
    surfaceVar: 'var(--color-surface-pastel-vanilla)',
  },
  SUBMITTED: {
    icon: 'send',
    colorVar: 'var(--color-feedback-attention)',
    surfaceVar: 'var(--color-surface-pastel-vanilla)',
  },
  APPROVED: {
    icon: 'check',
    colorVar: 'var(--color-feedback-success)',
    surfaceVar: 'var(--color-surface-pastel-mint)',
  },
  RETURNED: {
    icon: 'rotate-ccw',
    colorVar: 'var(--color-feedback-attention)',
    surfaceVar: 'var(--color-surface-pastel-vanilla)',
  },
  NOT_DONE: {
    icon: 'minus',
    colorVar: 'var(--color-text-muted)',
    surfaceVar: 'var(--color-surface-muted)',
  },
};

export const periodVisuals: Record<PeriodView, Visual> = {
  MORNING: {
    icon: 'sunrise',
    colorVar: 'var(--color-text-default)',
    surfaceVar: 'var(--color-period-morning)',
  },
  AFTERNOON: {
    icon: 'sun',
    colorVar: 'var(--color-text-default)',
    surfaceVar: 'var(--color-period-afternoon)',
  },
  NIGHT: {
    icon: 'moon',
    colorVar: 'var(--color-text-default)',
    surfaceVar: 'var(--color-period-night)',
  },
};
