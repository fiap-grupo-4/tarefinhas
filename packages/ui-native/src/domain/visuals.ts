import type { IconName } from '@app/icons';
import type { ResolvedTheme } from '@app/tokens';
import type { OccurrenceStatusView, PeriodView } from '@app/ui-contracts';

export const statusIcons: Record<OccurrenceStatusView, IconName> = {
  PENDING: 'clock',
  IN_PROGRESS: 'play',
  SUBMITTED: 'send',
  APPROVED: 'check',
  RETURNED: 'rotate-ccw',
  NOT_DONE: 'minus',
};

export function statusColor(status: OccurrenceStatusView, theme: ResolvedTheme): string {
  switch (status) {
    case 'PENDING':
    case 'NOT_DONE':
      return theme.colors.text.muted;
    case 'IN_PROGRESS':
    case 'SUBMITTED':
    case 'RETURNED':
      return theme.colors.feedback.attention;
    case 'APPROVED':
      return theme.colors.feedback.success;
  }
}

export function statusSurface(status: OccurrenceStatusView, theme: ResolvedTheme): string {
  const pastel = theme.colors.surface.pastel;
  switch (status) {
    case 'PENDING':
      return pastel.lavender;
    case 'IN_PROGRESS':
    case 'SUBMITTED':
    case 'RETURNED':
      return pastel.vanilla;
    case 'APPROVED':
      return pastel.mint;
    case 'NOT_DONE':
      return theme.colors.surface.muted;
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
