import type { ReactNode } from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { resolveTheme } from '@app/tokens';
import { UiThemeProvider } from '../../theme/ui-theme-provider';
import { Button } from './button';

const theme = resolveTheme();

function Wrapper({ children }: { children: ReactNode }) {
  return <UiThemeProvider theme={theme}>{children}</UiThemeProvider>;
}

describe('Button', () => {
  it('renders the label and calls onPress', async () => {
    const onPress = jest.fn();
    await render(<Button label="Save" onPress={onPress} />, { wrapper: Wrapper });

    fireEvent.press(screen.getByRole('button'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not call onPress when disabled', async () => {
    const onPress = jest.fn();
    await render(<Button label="Save" onPress={onPress} disabled />, { wrapper: Wrapper });

    fireEvent.press(screen.getByRole('button'));
    expect(onPress).not.toHaveBeenCalled();
  });

  it('marks the button as busy and disabled while loading', async () => {
    await render(<Button label="Save" onPress={() => {}} loading />, { wrapper: Wrapper });

    const button = screen.getByRole('button');
    expect(button.props.accessibilityState).toEqual({ disabled: true, busy: true });
  });

  it('supports icon-only usage with an accessible label', async () => {
    await render(<Button accessibilityLabel="Add task" iconName="plus" onPress={() => {}} />, {
      wrapper: Wrapper,
    });

    expect(screen.getByLabelText('Add task')).toBeTruthy();
  });
});
