import type { ReactNode } from 'react';
import { render, screen, userEvent } from '@testing-library/react-native';
import { resolveTheme } from '@app/tokens';
import { UiThemeProvider } from '../../theme/ui-theme-provider';
import { TopBar } from './top-bar';

const theme = resolveTheme();

function Wrapper({ children }: { children: ReactNode }) {
  return <UiThemeProvider theme={theme}>{children}</UiThemeProvider>;
}

describe('TopBar', () => {
  it('renders the title', async () => {
    await render(<TopBar title="Today's tasks" />, { wrapper: Wrapper });
    expect(screen.getByText("Today's tasks")).toBeTruthy();
  });

  it('calls onBack from the back button', async () => {
    const onBack = jest.fn();
    await render(<TopBar title="Task" onBack={onBack} backLabel="Go back" />, { wrapper: Wrapper });

    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'Go back' }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('renders action icon buttons', async () => {
    const onEdit = jest.fn();
    await render(
      <TopBar
        title="Task"
        actions={[{ accessibilityLabel: 'Edit', iconName: 'pencil', onPress: onEdit }]}
      />,
      { wrapper: Wrapper },
    );

    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'Edit' }));
    expect(onEdit).toHaveBeenCalledTimes(1);
  });
});
