import type { IconName } from '@app/icons';
import type { ResolvedTheme } from '@app/tokens';
import type { FeedbackTone } from '@app/ui-contracts';

export const toneIcons: Record<FeedbackTone, IconName> = {
  success: 'check',
  attention: 'bell',
  warning: 'triangle-alert',
  info: 'info',
  danger: 'x',
};

export function toneColor(tone: FeedbackTone, theme: ResolvedTheme): string {
  return theme.colors.feedback[tone === 'warning' ? 'attention' : tone];
}
