import type { ReactNode } from 'react';
import { render, screen } from '@testing-library/react-native';
import { resolveTheme } from '@app/tokens';
import { UiThemeProvider } from '../../theme/ui-theme-provider';
import { Stat } from './stat';

const theme = resolveTheme({}, {}, 'guardian');

function Wrapper({ children }: { children: ReactNode }) {
  return <UiThemeProvider theme={theme}>{children}</UiThemeProvider>;
}

describe('Stat', () => {
  it('renders value and label', async () => {
    await render(<Stat value={12} label="Done" tone="mint" />, { wrapper: Wrapper });
    expect(screen.getByText('12')).toBeTruthy();
    expect(screen.getByText('Done')).toBeTruthy();
  });
});
