import type { ReactNode } from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { resolveTheme } from '@app/tokens';
import { UiThemeProvider } from '../../theme/ui-theme-provider';
import { IconPicker } from './icon-picker';

const theme = resolveTheme();

function Wrapper({ children }: { children: ReactNode }) {
  return <UiThemeProvider theme={theme}>{children}</UiThemeProvider>;
}

const options = ['star', 'gift', 'book-open'] as const;

describe('IconPicker', () => {
  it('marks the selected icon', async () => {
    await render(
      <IconPicker label="Task icon" value="star" options={[...options]} onValueChange={() => {}} />,
      { wrapper: Wrapper },
    );

    expect(screen.getByLabelText('star').props.accessibilityState).toEqual(
      expect.objectContaining({ selected: true }),
    );
  });

  it('calls onValueChange when an icon is picked', async () => {
    const onValueChange = jest.fn();
    await render(
      <IconPicker
        label="Task icon"
        value="star"
        options={[...options]}
        onValueChange={onValueChange}
      />,
      { wrapper: Wrapper },
    );

    fireEvent.press(screen.getByLabelText('gift'));
    expect(onValueChange).toHaveBeenCalledWith('gift');
  });
});
