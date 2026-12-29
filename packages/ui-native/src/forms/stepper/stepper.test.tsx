import type { ReactNode } from 'react';
import { render, screen, userEvent } from '@testing-library/react-native';
import { resolveTheme } from '@app/tokens';
import { UiThemeProvider } from '../../theme/ui-theme-provider';
import { Stepper } from './stepper';

const theme = resolveTheme();

function Wrapper({ children }: { children: ReactNode }) {
  return <UiThemeProvider theme={theme}>{children}</UiThemeProvider>;
}

describe('Stepper', () => {
  it('increases and decreases the value within bounds', async () => {
    const onValueChange = jest.fn();
    await render(
      <Stepper label="Points" value={2} min={0} max={3} onValueChange={onValueChange} />,
      {
        wrapper: Wrapper,
      },
    );

    const user = userEvent.setup();
    await user.press(screen.getByLabelText('Increase Points'));
    expect(onValueChange).toHaveBeenCalledWith(3);

    await user.press(screen.getByLabelText('Decrease Points'));
    expect(onValueChange).toHaveBeenCalledWith(1);
  });

  it('disables the decrease button at the minimum', async () => {
    const onValueChange = jest.fn();
    await render(
      <Stepper label="Points" value={0} min={0} max={3} onValueChange={onValueChange} />,
      {
        wrapper: Wrapper,
      },
    );

    expect(screen.getByLabelText('Decrease Points').props.accessibilityState).toEqual({
      disabled: true,
    });
    const user = userEvent.setup();
    await user.press(screen.getByLabelText('Decrease Points'));
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('takes the increase and decrease names from the caller', async () => {
    await render(
      <Stepper
        label="Pontos"
        value={5}
        onValueChange={() => {}}
        increaseLabel="Aumentar pontos"
        decreaseLabel="Diminuir pontos"
      />,
      { wrapper: Wrapper },
    );
    expect(screen.getByLabelText('Aumentar pontos')).toBeTruthy();
    expect(screen.getByLabelText('Diminuir pontos')).toBeTruthy();
  });
});
