import type { ReactNode } from 'react';
import { render, screen } from '@testing-library/react-native';
import { resolveTheme } from '@app/tokens';
import { UiThemeProvider } from '../../theme/ui-theme-provider';
import { Surface } from './surface';

const theme = resolveTheme();

function Wrapper({ children }: { children: ReactNode }) {
  return <UiThemeProvider theme={theme}>{children}</UiThemeProvider>;
}

describe('Surface', () => {
  it('renders children', async () => {
    await render(
      <Surface testID="surface">
        <></>
      </Surface>,
      { wrapper: Wrapper },
    );
    expect(screen.getByTestId('surface')).toBeTruthy();
  });

  it('applies testID', async () => {
    await render(
      <Surface testID="surface-id">
        <></>
      </Surface>,
      { wrapper: Wrapper },
    );
    expect(screen.getByTestId('surface-id')).toBeTruthy();
  });
});
