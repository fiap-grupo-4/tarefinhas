import type { ReactNode } from 'react';
import { render, screen } from '@testing-library/react-native';
import { resolveTheme } from '@app/tokens';
import { UiThemeProvider } from '../../theme/ui-theme-provider';
import { Icon } from './icon';

const theme = resolveTheme();

function Wrapper({ children }: { children: ReactNode }) {
  return <UiThemeProvider theme={theme}>{children}</UiThemeProvider>;
}

describe('Icon', () => {
  it('renders an accessible icon', async () => {
    await render(<Icon name="check" accessibilityLabel="Done" testID="icon-id" />, {
      wrapper: Wrapper,
    });
    expect(screen.getByLabelText('Done')).toBeTruthy();
    expect(screen.getByTestId('icon-id')).toBeTruthy();
  });
});
