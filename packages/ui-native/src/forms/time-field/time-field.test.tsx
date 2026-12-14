import type { ReactNode } from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { resolveTheme } from '@app/tokens';
import { UiThemeProvider } from '../../theme/ui-theme-provider';
import { TimeField } from './time-field';

const theme = resolveTheme();

function Wrapper({ children }: { children: ReactNode }) {
  return <UiThemeProvider theme={theme}>{children}</UiThemeProvider>;
}

describe('TimeField', () => {
  it('exposes the label on the input', async () => {
    await render(<TimeField label="Start" value="07:30" onValueChange={() => {}} />, {
      wrapper: Wrapper,
    });

    expect(screen.getByLabelText('Start')).toBeTruthy();
  });

  it('masks typed digits as HH:MM', async () => {
    const onValueChange = jest.fn();
    await render(<TimeField label="Start" value="" onValueChange={onValueChange} />, {
      wrapper: Wrapper,
    });

    fireEvent.changeText(screen.getByLabelText('Start'), '0830');
    expect(onValueChange).toHaveBeenLastCalledWith('08:30');
  });
});
