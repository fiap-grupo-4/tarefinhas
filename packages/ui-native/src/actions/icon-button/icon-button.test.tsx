import type { ReactNode } from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { resolveTheme } from '@app/tokens';
import { UiThemeProvider } from '../../theme/ui-theme-provider';
import { IconButton } from './icon-button';

const theme = resolveTheme();

function Wrapper({ children }: { children: ReactNode }) {
  return <UiThemeProvider theme={theme}>{children}</UiThemeProvider>;
}

describe('IconButton', () => {
  it('calls onPress and exposes the accessible label', async () => {
    const onPress = jest.fn();
    await render(<IconButton accessibilityLabel="Close" iconName="x" onPress={onPress} />, {
      wrapper: Wrapper,
    });

    fireEvent.press(screen.getByLabelText('Close'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not call onPress when disabled', async () => {
    const onPress = jest.fn();
    await render(
      <IconButton accessibilityLabel="Close" iconName="x" onPress={onPress} disabled />,
      { wrapper: Wrapper },
    );

    fireEvent.press(screen.getByLabelText('Close'));
    expect(onPress).not.toHaveBeenCalled();
  });
});
