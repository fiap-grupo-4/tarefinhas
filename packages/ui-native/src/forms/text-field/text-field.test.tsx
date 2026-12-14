import type { ReactNode } from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { resolveTheme } from '@app/tokens';
import { UiThemeProvider } from '../../theme/ui-theme-provider';
import { TextField } from './text-field';

const theme = resolveTheme();

function Wrapper({ children }: { children: ReactNode }) {
  return <UiThemeProvider theme={theme}>{children}</UiThemeProvider>;
}

describe('TextField', () => {
  it('renders the label and exposes it on the input', async () => {
    await render(<TextField label="Name" value="" onChangeText={() => {}} />, {
      wrapper: Wrapper,
    });

    expect(screen.getByText('Name')).toBeTruthy();
    expect(screen.getByLabelText('Name')).toBeTruthy();
  });

  it('calls onChangeText when typing', async () => {
    const onChangeText = jest.fn();
    await render(<TextField label="Name" value="" onChangeText={onChangeText} />, {
      wrapper: Wrapper,
    });

    fireEvent.changeText(screen.getByLabelText('Name'), 'Ana');
    expect(onChangeText).toHaveBeenCalledWith('Ana');
  });

  it('announces errors', async () => {
    await render(
      <TextField label="Name" value="" onChangeText={() => {}} error="Required" />,
      { wrapper: Wrapper },
    );

    expect(screen.getByText('Required')).toBeTruthy();
  });

  it('uses secure entry when requested', async () => {
    await render(
      <TextField label="PIN" value="" onChangeText={() => {}} secureTextEntry />,
      { wrapper: Wrapper },
    );

    expect(screen.getByLabelText('PIN').props.secureTextEntry).toBe(true);
  });
});
