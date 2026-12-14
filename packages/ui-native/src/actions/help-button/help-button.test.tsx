import type { ReactNode } from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { resolveTheme } from '@app/tokens';
import { UiThemeProvider } from '../../theme/ui-theme-provider';
import { HelpButton } from './help-button';

const theme = resolveTheme();

function Wrapper({ children }: { children: ReactNode }) {
  return <UiThemeProvider theme={theme}>{children}</UiThemeProvider>;
}

describe('HelpButton', () => {
  it('renders the label and calls onPress', async () => {
    const onPress = jest.fn();
    await render(<HelpButton label="I need help" onPress={onPress} />, { wrapper: Wrapper });

    fireEvent.press(screen.getByRole('button'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not call onPress when disabled', async () => {
    const onPress = jest.fn();
    await render(<HelpButton label="I need help" onPress={onPress} disabled />, {
      wrapper: Wrapper,
    });

    fireEvent.press(screen.getByRole('button'));
    expect(onPress).not.toHaveBeenCalled();
  });
});
