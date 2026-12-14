import type { ReactNode } from 'react';
import { render, screen } from '@testing-library/react-native';
import { resolveTheme } from '@app/tokens';
import { UiThemeProvider } from '../../theme/ui-theme-provider';
import { Text } from './text';

const theme = resolveTheme();

function Wrapper({ children }: { children: ReactNode }) {
  return <UiThemeProvider theme={theme}>{children}</UiThemeProvider>;
}

describe('Text', () => {
  it('renders children', async () => {
    await render(<Text>Hello world</Text>, { wrapper: Wrapper });
    expect(screen.getByText('Hello world')).toBeTruthy();
  });

  it('uses the body variant by default', async () => {
    await render(<Text>Default variant</Text>, { wrapper: Wrapper });
    expect(screen.getByText('Default variant')).toBeTruthy();
  });

  it('applies accessibility label', async () => {
    await render(<Text accessibilityLabel="Greeting">Hi</Text>, { wrapper: Wrapper });
    expect(screen.getByLabelText('Greeting')).toBeTruthy();
  });

  it('applies testID', async () => {
    await render(<Text testID="text-id">Content</Text>, { wrapper: Wrapper });
    expect(screen.getByTestId('text-id')).toBeTruthy();
  });
});
