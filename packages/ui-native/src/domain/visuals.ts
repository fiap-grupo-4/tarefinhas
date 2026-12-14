import type { IconName } from '@app/icons';
import type { ResolvedTheme } from '@app/tokens';
import type { OccurrenceStatusView, PeriodView } from '@app/ui-contracts';

export const statusIcons: Record<OccurrenceStatusView, IconName> = {
  PENDING: 'clock',
  IN_PROGRESS: 'play',
  SUBMITTED: 'send',
  APPROVED: 'check-check',
  RETURNED: 'triangle-alert',
  NOT_DONE: 'x',
};

export function statusColor(status: OccurrenceStatusView, theme: ResolvedTheme): string {
  switch (status) {
    case 'PENDING':
      return theme.colors.text.muted;
    case 'IN_PROGRESS':
    case 'RETURNED':
      return theme.colors.feedback.attention;
    case 'SUBMITTED':
      return theme.colors.feedback.info;
    case 'APPROVED':
      return theme.colors.feedback.success;
    case 'NOT_DONE':
      return theme.colors.feedback.danger;
  }
}

export const periodIcons: Record<PeriodView, IconName> = {
  MORNING: 'sunrise',
  AFTERNOON: 'sun',
  NIGHT: 'moon',
};

export function periodColor(period: PeriodView, theme: ResolvedTheme): string {
  return theme.colors.period[period.toLowerCase() as 'morning' | 'afternoon' | 'night'];
}
