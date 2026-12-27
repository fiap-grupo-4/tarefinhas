import type { ReactNode } from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { resolveTheme } from '@app/tokens';
import { UiThemeProvider } from '../../theme/ui-theme-provider';
import { ErrorState } from './error-state';

const theme = resolveTheme({}, {}, 'child');

function Wrapper({ children }: { children: ReactNode }) {
  return <UiThemeProvider theme={theme}>{children}</UiThemeProvider>;
}

describe('ErrorState', () => {
  it('shows the message and retries', async () => {
    const onAction = jest.fn();
    await render(
      <ErrorState message="Could not open now." actionLabel="Try again" onAction={onAction} />,
      { wrapper: Wrapper },
    );
    expect(screen.getByText('Could not open now.')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });
});
