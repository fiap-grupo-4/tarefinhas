import type { ReactNode } from 'react';
import { render, screen, userEvent } from '@testing-library/react-native';
import { resolveTheme } from '@app/tokens';
import { UiThemeProvider } from '../../theme/ui-theme-provider';
import { Toast } from './toast';

const theme = resolveTheme();

function Wrapper({ children }: { children: ReactNode }) {
  return <UiThemeProvider theme={theme}>{children}</UiThemeProvider>;
}

describe('Toast', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('announces the message in a polite live region', async () => {
    await render(<Toast message="Task approved" tone="success" />, { wrapper: Wrapper });

    const toast = screen.getByText('Task approved').parent;
    expect(toast?.props.accessibilityLiveRegion).toBe('polite');
  });

  it('auto dismisses after durationMs', async () => {
    const onDismiss = jest.fn();
    await render(<Toast message="Saved" tone="success" durationMs={4000} onDismiss={onDismiss} />, {
      wrapper: Wrapper,
    });

    jest.advanceTimersByTime(4000);
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('calls onAction from the action button', async () => {
    const onAction = jest.fn();
    await render(<Toast message="Saved" tone="info" actionLabel="Undo" onAction={onAction} />, {
      wrapper: Wrapper,
    });

    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'Undo' }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });
});
