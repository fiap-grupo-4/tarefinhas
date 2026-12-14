import type { ReactNode } from 'react';
import { render } from '@testing-library/react-native';
import { resolveTheme } from '@app/tokens';
import { UiThemeProvider } from '../../theme/ui-theme-provider';
import { Icon } from './icon';

const theme = resolveTheme();

function Wrapper({ children }: { children: ReactNode }) {
  return <UiThemeProvider theme={theme}>{children}</UiThemeProvider>;
}

describe('Icon', () => {
  it('renders an icon', async () => {
    const { toJSON } = await render(<Icon name="check" accessibilityLabel="Done" />, {
      wrapper: Wrapper,
    });
    expect(toJSON()).toBeTruthy();
  });
});
