import type { ReactNode } from 'react';
import { render, screen } from '@testing-library/react-native';
import { resolveTheme } from '@app/tokens';
import { UiThemeProvider } from '../../theme/ui-theme-provider';
import { Avatar } from './avatar';

const theme = resolveTheme();

function Wrapper({ children }: { children: ReactNode }) {
  return <UiThemeProvider theme={theme}>{children}</UiThemeProvider>;
}

describe('Avatar', () => {
  it('renders initials from name', async () => {
    await render(<Avatar name="Ana Silva" />, { wrapper: Wrapper });
    expect(screen.getByLabelText('Ana Silva')).toBeTruthy();
    expect(screen.getByText('AS')).toBeTruthy();
  });

  it('renders image when url is provided', async () => {
    await render(<Avatar name="Ana Silva" imageUrl="https://example.com/avatar.png" />, {
      wrapper: Wrapper,
    });
    expect(screen.getByLabelText('Ana Silva')).toBeTruthy();
  });

  it('uses default size', async () => {
    await render(<Avatar name="Ana Silva" testID="avatar-id" />, { wrapper: Wrapper });
    expect(screen.getByTestId('avatar-id')).toBeTruthy();
  });
});
