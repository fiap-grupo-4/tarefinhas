import type { ReactNode } from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { resolveTheme } from '@app/tokens';
import { UiThemeProvider } from '../../theme/ui-theme-provider';
import { ListenButton } from './listen-button';

const theme = resolveTheme({}, {}, 'child');

function Wrapper({ children }: { children: ReactNode }) {
  return <UiThemeProvider theme={theme}>{children}</UiThemeProvider>;
}

describe('ListenButton', () => {
  it('exposes its label and calls onPress', async () => {
    const onPress = jest.fn();
    await render(<ListenButton accessibilityLabel="Listen" onPress={onPress} />, {
      wrapper: Wrapper,
    });

    fireEvent.press(screen.getByRole('button', { name: 'Listen' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
