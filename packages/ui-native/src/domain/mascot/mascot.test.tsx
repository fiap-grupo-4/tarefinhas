import type { ReactNode } from 'react';
import { render, screen } from '@testing-library/react-native';
import { resolveTheme } from '@app/tokens';
import { UiThemeProvider } from '../../theme/ui-theme-provider';
import { Mascot } from './mascot';

const theme = resolveTheme({}, {}, 'child');

function Wrapper({ children }: { children: ReactNode }) {
  return <UiThemeProvider theme={theme}>{children}</UiThemeProvider>;
}

describe('Mascot', () => {
  it('exposes an image only when labelled', async () => {
    await render(<Mascot pose="happy" accessibilityLabel="Tico is happy" />, { wrapper: Wrapper });
    expect(screen.getByLabelText('Tico is happy')).toBeTruthy();
  });
});
