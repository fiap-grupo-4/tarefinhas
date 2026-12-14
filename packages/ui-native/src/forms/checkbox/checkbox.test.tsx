import type { ReactNode } from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { resolveTheme } from '@app/tokens';
import { UiThemeProvider } from '../../theme/ui-theme-provider';
import { Checkbox } from './checkbox';

const theme = resolveTheme();

function Wrapper({ children }: { children: ReactNode }) {
  return <UiThemeProvider theme={theme}>{children}</UiThemeProvider>;
}

describe('Checkbox', () => {
  it('exposes checkbox role and checked state', async () => {
    await render(<Checkbox label="Done" checked={true} onCheckedChange={() => {}} />, {
      wrapper: Wrapper,
    });

    const control = screen.getByRole('checkbox');
    expect(control.props.accessibilityState).toEqual({ checked: true, disabled: false });
  });

  it('calls onCheckedChange when toggled', async () => {
    const onCheckedChange = jest.fn();
    await render(<Checkbox label="Done" checked={false} onCheckedChange={onCheckedChange} />, {
      wrapper: Wrapper,
    });

    fireEvent.press(screen.getByRole('checkbox'));
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });
});
