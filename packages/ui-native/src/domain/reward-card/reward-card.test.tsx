import type { ReactNode } from 'react';
import { render, screen, userEvent } from '@testing-library/react-native';
import { resolveTheme } from '@app/tokens';
import { UiThemeProvider } from '../../theme/ui-theme-provider';
import { RewardCard } from './reward-card';

const theme = resolveTheme();

function Wrapper({ children }: { children: ReactNode }) {
  return <UiThemeProvider theme={theme}>{children}</UiThemeProvider>;
}

describe('RewardCard', () => {
  it('renders title and cost label', async () => {
    await render(
      <RewardCard
        title="Movie night"
        cost={100}
        costLabel="100 pts"
        requestLabel="Ask"
        onRequest={() => {}}
      />,
      { wrapper: Wrapper },
    );

    expect(screen.getByText('Movie night')).toBeTruthy();
    expect(screen.getByText('100 pts')).toBeTruthy();
  });

  it('calls onRequest from the request button', async () => {
    const onRequest = jest.fn();
    await render(
      <RewardCard
        title="Movie night"
        cost={100}
        costLabel="100 pts"
        requestLabel="Ask"
        onRequest={onRequest}
      />,
      { wrapper: Wrapper },
    );

    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'Ask' }));
    expect(onRequest).toHaveBeenCalledTimes(1);
  });

  it('shows the missing label when disabled', async () => {
    await render(
      <RewardCard
        title="Movie night"
        cost={100}
        costLabel="100 pts"
        missingLabel="Missing 40 pts"
        requestLabel="Ask"
        onRequest={() => {}}
        disabled
      />,
      { wrapper: Wrapper },
    );

    expect(screen.getByText('Missing 40 pts')).toBeTruthy();
  });
});
