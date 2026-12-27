import type { ReactNode } from 'react';
import { render, screen, userEvent } from '@testing-library/react-native';
import { resolveTheme } from '@app/tokens';
import { UiThemeProvider } from '../../theme/ui-theme-provider';
import { Select } from './select';

const theme = resolveTheme();

function Wrapper({ children }: { children: ReactNode }) {
  return <UiThemeProvider theme={theme}>{children}</UiThemeProvider>;
}

const options = [
  { label: 'Morning', value: 'MORNING' },
  { label: 'Afternoon', value: 'AFTERNOON' },
];

describe('Select', () => {
  it('shows the selected option label', async () => {
    await render(
      <Select label="Period" value="MORNING" options={options} onValueChange={() => {}} />,
      {
        wrapper: Wrapper,
      },
    );

    expect(screen.getByText('Morning')).toBeTruthy();
  });

  it('opens options and calls onValueChange', async () => {
    const onValueChange = jest.fn();
    await render(
      <Select label="Period" value="MORNING" options={options} onValueChange={onValueChange} />,
      { wrapper: Wrapper },
    );

    const user = userEvent.setup();
    await user.press(screen.getByLabelText('Period'));
    await user.press(screen.getByText('Afternoon'));
    expect(onValueChange).toHaveBeenCalledWith('AFTERNOON');
  });
});
