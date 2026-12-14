import type { ReactNode } from 'react';
import { render, screen, userEvent } from '@testing-library/react-native';
import { resolveTheme } from '@app/tokens';
import { UiThemeProvider } from '../../theme/ui-theme-provider';
import { ListItem } from './list-item';

const theme = resolveTheme();

function Wrapper({ children }: { children: ReactNode }) {
  return <UiThemeProvider theme={theme}>{children}</UiThemeProvider>;
}

describe('ListItem', () => {
  it('renders title and description', async () => {
    await render(<ListItem title="Brush teeth" description="Morning routine" />, {
      wrapper: Wrapper,
    });

    expect(screen.getByText('Brush teeth')).toBeTruthy();
    expect(screen.getByText('Morning routine')).toBeTruthy();
  });

  it('calls onPress when pressed', async () => {
    const onPress = jest.fn();
    await render(<ListItem title="Brush teeth" onPress={onPress} />, { wrapper: Wrapper });

    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'Brush teeth' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('renders without a button role when not pressable', async () => {
    await render(<ListItem title="Brush teeth" />, { wrapper: Wrapper });
    expect(screen.queryByRole('button')).toBeNull();
  });
});
