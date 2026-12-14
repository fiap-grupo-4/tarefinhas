import type { ReactNode } from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { resolveTheme } from '@app/tokens';
import { UiThemeProvider } from '../../theme/ui-theme-provider';
import { Switch } from './switch';

const theme = resolveTheme();

function Wrapper({ children }: { children: ReactNode }) {
  return <UiThemeProvider theme={theme}>{children}</UiThemeProvider>;
}

describe('Switch', () => {
  it('exposes switch role and checked state', async () => {
    await render(<Switch label="Sounds" value={true} onValueChange={() => {}} />, {
      wrapper: Wrapper,
    });

    const control = screen.getByRole('switch');
    expect(control.props.accessibilityState).toEqual({ checked: true, disabled: false });
  });

  it('calls onValueChange when toggled', async () => {
    const onValueChange = jest.fn();
    await render(<Switch label="Sounds" value={false} onValueChange={onValueChange} />, {
      wrapper: Wrapper,
    });

    fireEvent.press(screen.getByRole('switch'));
    expect(onValueChange).toHaveBeenCalledWith(true);
  });
});
