import type { ReactNode } from 'react';
import { render, screen } from '@testing-library/react-native';
import { resolveTheme } from '@app/tokens';
import { UiThemeProvider } from '../../theme/ui-theme-provider';
import { PointsBadge } from './points-badge';

const theme = resolveTheme();

function Wrapper({ children }: { children: ReactNode }) {
  return <UiThemeProvider theme={theme}>{children}</UiThemeProvider>;
}

describe('PointsBadge', () => {
  it('shows the points value with an accessible name', async () => {
    await render(<PointsBadge points={120} accessibilityLabel="120 points" />, {
      wrapper: Wrapper,
    });

    expect(screen.getByLabelText('120 points')).toBeTruthy();
  });
});
