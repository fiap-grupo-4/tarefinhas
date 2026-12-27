import type { ReactNode } from 'react';
import { render, screen } from '@testing-library/react-native';
import { resolveTheme } from '@app/tokens';
import { UiThemeProvider } from '../../theme/ui-theme-provider';
import { LevelBadge } from './level-badge';

const theme = resolveTheme({}, {}, 'child');

function Wrapper({ children }: { children: ReactNode }) {
  return <UiThemeProvider theme={theme}>{children}</UiThemeProvider>;
}

describe('LevelBadge', () => {
  it('shows the level name', async () => {
    await render(<LevelBadge level={3} label="Steady" />, { wrapper: Wrapper });
    expect(screen.getByText('Steady')).toBeTruthy();
  });
});
