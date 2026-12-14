import type { ReactNode } from 'react';
import { render, screen } from '@testing-library/react-native';
import { resolveTheme } from '@app/tokens';
import { UiThemeProvider } from '../../theme/ui-theme-provider';
import { Stack } from './stack';

const theme = resolveTheme();

function Wrapper({ children }: { children: ReactNode }) {
  return <UiThemeProvider theme={theme}>{children}</UiThemeProvider>;
}

describe('Stack', () => {
  it('renders children', async () => {
    await render(
      <Stack testID="stack">
        <></>
      </Stack>,
      { wrapper: Wrapper },
    );
    expect(screen.getByTestId('stack')).toBeTruthy();
  });

  it('applies testID', async () => {
    await render(
      <Stack testID="stack-id">
        <></>
      </Stack>,
      { wrapper: Wrapper },
    );
    expect(screen.getByTestId('stack-id')).toBeTruthy();
  });
});
