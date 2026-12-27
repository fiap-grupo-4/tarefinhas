import type { ReactNode } from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { resolveTheme } from '@app/tokens';
import { UiThemeProvider } from '../../theme/ui-theme-provider';
import { SegmentedControl } from './segmented-control';

const theme = resolveTheme();

function Wrapper({ children }: { children: ReactNode }) {
  return <UiThemeProvider theme={theme}>{children}</UiThemeProvider>;
}

const options = [
  { label: 'One', value: 'ONE' },
  { label: 'Two', value: 'TWO' },
];

describe('SegmentedControl', () => {
  it('marks the selected option', async () => {
    await render(
      <SegmentedControl label="Choice" value="ONE" options={options} onValueChange={() => {}} />,
      { wrapper: Wrapper },
    );

    expect(screen.getByRole('radio', { name: 'One' }).props.accessibilityState).toEqual(
      expect.objectContaining({ selected: true }),
    );
    expect(screen.getByRole('radio', { name: 'Two' }).props.accessibilityState).toEqual(
      expect.objectContaining({ selected: false }),
    );
  });

  it('calls onValueChange when an option is picked', async () => {
    const onValueChange = jest.fn();
    await render(
      <SegmentedControl
        label="Choice"
        value="ONE"
        options={options}
        onValueChange={onValueChange}
      />,
      { wrapper: Wrapper },
    );

    fireEvent.press(screen.getByRole('radio', { name: 'Two' }));
    expect(onValueChange).toHaveBeenCalledWith('TWO');
  });
});
