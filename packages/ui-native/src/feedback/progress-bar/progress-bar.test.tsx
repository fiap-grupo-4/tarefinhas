import type { ReactNode } from 'react';
import { render, screen } from '@testing-library/react-native';
import { resolveTheme } from '@app/tokens';
import { UiThemeProvider } from '../../theme/ui-theme-provider';
import { ProgressBar } from './progress-bar';

const theme = resolveTheme();

function Wrapper({ children }: { children: ReactNode }) {
  return <UiThemeProvider theme={theme}>{children}</UiThemeProvider>;
}

describe('ProgressBar', () => {
  it('exposes progressbar semantics with label and values', async () => {
    await render(<ProgressBar value={3} max={5} label="Tasks done" valueText="3 of 5" />, {
      wrapper: Wrapper,
    });

    const bar = screen.getByLabelText('Tasks done');
    expect(bar.props.accessibilityRole).toBe('progressbar');
    expect(bar.props.accessibilityValue).toEqual({ min: 0, max: 5, now: 3, text: '3 of 5' });
  });

  it('clamps value above max', async () => {
    await render(<ProgressBar value={9} max={5} label="Tasks done" />, { wrapper: Wrapper });
    expect(screen.getByLabelText('Tasks done').props.accessibilityValue.now).toBe(5);
  });
});
