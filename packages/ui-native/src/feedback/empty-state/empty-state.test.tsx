import type { ReactNode } from 'react';
import { render, screen, userEvent } from '@testing-library/react-native';
import { resolveTheme } from '@app/tokens';
import { UiThemeProvider } from '../../theme/ui-theme-provider';
import { EmptyState } from './empty-state';

const theme = resolveTheme();

function Wrapper({ children }: { children: ReactNode }) {
  return <UiThemeProvider theme={theme}>{children}</UiThemeProvider>;
}

describe('EmptyState', () => {
  it('renders title and description', async () => {
    await render(
      <EmptyState
        title="No tasks yet"
        description="Create the first task for today"
        iconName="notebook-pen"
      />,
      { wrapper: Wrapper },
    );

    expect(screen.getByText('No tasks yet')).toBeTruthy();
    expect(screen.getByText('Create the first task for today')).toBeTruthy();
  });

  it('calls onAction from the action button', async () => {
    const onAction = jest.fn();
    await render(
      <EmptyState
        title="No tasks yet"
        iconName="notebook-pen"
        actionLabel="Create task"
        onAction={onAction}
      />,
      { wrapper: Wrapper },
    );

    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'Create task' }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });
});
