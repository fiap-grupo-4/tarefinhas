import type { ReactNode } from 'react';
import { render, screen } from '@testing-library/react-native';
import { resolveTheme } from '@app/tokens';
import { UiThemeProvider } from '../../theme/ui-theme-provider';
import { Divider } from './divider';

const theme = resolveTheme();

function Wrapper({ children }: { children: ReactNode }) {
  return <UiThemeProvider theme={theme}>{children}</UiThemeProvider>;
}

describe('Divider', () => {
  it('renders horizontal divider', async () => {
    await render(<Divider testID="divider" />, { wrapper: Wrapper });
    expect(screen.getByTestId('divider')).toBeTruthy();
  });

  it('renders vertical divider', async () => {
    await render(<Divider orientation="vertical" testID="divider-v" />, { wrapper: Wrapper });
    expect(screen.getByTestId('divider-v')).toBeTruthy();
  });

  it('applies testID', async () => {
    await render(<Divider testID="divider-id" />, { wrapper: Wrapper });
    expect(screen.getByTestId('divider-id')).toBeTruthy();
  });
});
