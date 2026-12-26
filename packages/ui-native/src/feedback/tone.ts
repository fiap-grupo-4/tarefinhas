import type { IconName } from '@app/icons';
import type { ResolvedTheme } from '@app/tokens';
import type { FeedbackTone } from '@app/ui-contracts';

export const toneIcons: Record<FeedbackTone, IconName> = {
  success: 'circle-check',
  attention: 'bell',
  warning: 'triangle-alert',
  info: 'info',
  danger: 'circle-alert',
};

export function toneColor(tone: FeedbackTone, theme: ResolvedTheme): string {
  return theme.colors.feedback[tone === 'warning' ? 'attention' : tone];
}

export function toneSurface(tone: FeedbackTone, theme: ResolvedTheme): string {
  const feedback = theme.colors.feedback;
  switch (tone) {
    case 'success':
      return feedback.successSurface;
    case 'attention':
    case 'warning':
      return feedback.attentionSurface;
    case 'info':
      return feedback.infoSurface;
    case 'danger':
      return theme.colors.surface.page;
  }
}
