import type { ReactNode } from 'react';
import { render, screen, userEvent } from '@testing-library/react-native';
import { resolveTheme } from '@app/tokens';
import { UiThemeProvider } from '../../theme/ui-theme-provider';
import { Banner } from './banner';

const theme = resolveTheme();

function Wrapper({ children }: { children: ReactNode }) {
  return <UiThemeProvider theme={theme}>{children}</UiThemeProvider>;
}

describe('Banner', () => {
  it('renders title and message', async () => {
    await render(<Banner title="Heads up" message="Review pending tasks" tone="info" />, {
      wrapper: Wrapper,
    });

    expect(screen.getByText('Heads up')).toBeTruthy();
    expect(screen.getByText('Review pending tasks')).toBeTruthy();
  });

  it('calls onAction from the action button', async () => {
    const onAction = jest.fn();
    await render(
      <Banner message="Review" tone="attention" actionLabel="Open" onAction={onAction} />,
      { wrapper: Wrapper },
    );

    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'Open' }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });
});
