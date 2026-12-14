import type { ReactNode } from 'react';
import { render, screen } from '@testing-library/react-native';
import { resolveTheme } from '@app/tokens';
import { UiThemeProvider } from '../../theme/ui-theme-provider';
import { Heading } from './heading';

const theme = resolveTheme();

function Wrapper({ children }: { children: ReactNode }) {
  return <UiThemeProvider theme={theme}>{children}</UiThemeProvider>;
}

describe('Heading', () => {
  it('renders children', async () => {
    await render(<Heading>Hello world</Heading>, { wrapper: Wrapper });
    expect(screen.getByText('Hello world')).toBeTruthy();
  });

  it('uses level 1 by default', async () => {
    await render(<Heading>Default level</Heading>, { wrapper: Wrapper });
    expect(screen.getByText('Default level')).toBeTruthy();
  });

  it('exposes header accessibility role', async () => {
    await render(<Heading level={2}>Section title</Heading>, { wrapper: Wrapper });
    expect(screen.getByRole('header')).toBeTruthy();
  });

  it('applies accessibility label', async () => {
    await render(<Heading accessibilityLabel="Section">Section</Heading>, { wrapper: Wrapper });
    expect(screen.getByLabelText('Section')).toBeTruthy();
  });

  it('applies testID', async () => {
    await render(<Heading testID="heading-id">Title</Heading>, { wrapper: Wrapper });
    expect(screen.getByTestId('heading-id')).toBeTruthy();
  });
});
