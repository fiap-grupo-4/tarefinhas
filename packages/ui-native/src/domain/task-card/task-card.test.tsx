import type { ReactNode } from 'react';
import { render, screen, userEvent } from '@testing-library/react-native';
import { resolveTheme } from '@app/tokens';
import { UiThemeProvider } from '../../theme/ui-theme-provider';
import { TaskCard } from './task-card';

const theme = resolveTheme();

function Wrapper({ children }: { children: ReactNode }) {
  return <UiThemeProvider theme={theme}>{children}</UiThemeProvider>;
}

describe('TaskCard', () => {
  it('renders title, status pill and points', async () => {
    await render(
      <TaskCard
        title="Brush teeth"
        iconName="bath"
        status="PENDING"
        statusLabel="Pending"
        points={10}
        pointsLabel="+10 pts"
      />,
      { wrapper: Wrapper },
    );

    expect(screen.getByText('Brush teeth')).toBeTruthy();
    expect(screen.getByText('Pending')).toBeTruthy();
    expect(screen.getByText('+10 pts')).toBeTruthy();
  });

  it('calls onPress when pressed', async () => {
    const onPress = jest.fn();
    await render(
      <TaskCard
        title="Brush teeth"
        iconName="bath"
        status="PENDING"
        statusLabel="Pending"
        onPress={onPress}
      />,
      { wrapper: Wrapper },
    );

    const user = userEvent.setup();
    await user.press(screen.getByRole('button'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('calls onAction from the action button', async () => {
    const onAction = jest.fn();
    await render(
      <TaskCard
        title="Brush teeth"
        iconName="bath"
        status="SUBMITTED"
        statusLabel="Submitted"
        actionLabel="Approve"
        onAction={onAction}
      />,
      { wrapper: Wrapper },
    );

    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'Approve' }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });
});
