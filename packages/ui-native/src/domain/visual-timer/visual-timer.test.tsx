import type { ReactNode } from 'react';
import { render, screen } from '@testing-library/react-native';
import { resolveTheme } from '@app/tokens';
import { UiThemeProvider } from '../../theme/ui-theme-provider';
import { VisualTimer } from './visual-timer';

const theme = resolveTheme();

function Wrapper({ children }: { children: ReactNode }) {
  return <UiThemeProvider theme={theme}>{children}</UiThemeProvider>;
}

describe('VisualTimer', () => {
  it('exposes timer semantics with label and values', async () => {
    await render(
      <VisualTimer totalSeconds={120} remainingSeconds={60} label="Time left" valueText="1 min" />,
      { wrapper: Wrapper },
    );

    const timer = screen.getByLabelText('Time left');
    expect(timer.props.accessibilityRole).toBe('progressbar');
    expect(timer.props.accessibilityValue).toEqual({ min: 0, max: 120, now: 60, text: '1 min' });
  });

  it('clamps remaining time to the total', async () => {
    await render(
      <VisualTimer totalSeconds={120} remainingSeconds={180} label="Time left" valueText="2 min" />,
      { wrapper: Wrapper },
    );
    expect(screen.getByLabelText('Time left').props.accessibilityValue.now).toBe(120);
  });
});
