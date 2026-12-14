import type { ReactNode } from 'react';
import { Text } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import { resolveTheme } from '@app/tokens';
import { UiThemeProvider } from '../../theme/ui-theme-provider';
import { ToastViewport } from './toast-viewport';

const theme = resolveTheme();

function Wrapper({ children }: { children: ReactNode }) {
  return <UiThemeProvider theme={theme}>{children}</UiThemeProvider>;
}

describe('ToastViewport', () => {
  it('renders children inside a live region', async () => {
    await render(
      <ToastViewport>
        <Text>Saved</Text>
      </ToastViewport>,
      { wrapper: Wrapper },
    );

    const viewport = screen.getByText('Saved').parent;
    expect(viewport?.props.accessibilityLiveRegion).toBe('polite');
  });
});
