import type { ReactNode } from 'react';
import { render, screen, userEvent } from '@testing-library/react-native';
import { resolveTheme } from '@app/tokens';
import { UiThemeProvider } from '../../theme/ui-theme-provider';
import { ChoiceCard } from './choice-card';

const theme = resolveTheme();

function Wrapper({ children }: { children: ReactNode }) {
  return <UiThemeProvider theme={theme}>{children}</UiThemeProvider>;
}

describe('ChoiceCard', () => {
  it('exposes radio semantics with selected state', async () => {
    await render(<ChoiceCard title="Shower" iconName="shower-head" selected onPress={() => {}} />, {
      wrapper: Wrapper,
    });

    const option = screen.getByRole('radio');
    expect(option.props.accessibilityState).toEqual({ selected: true });
  });

  it('calls onPress when pressed', async () => {
    const onPress = jest.fn();
    await render(
      <ChoiceCard title="Shower" iconName="shower-head" selected={false} onPress={onPress} />,
      { wrapper: Wrapper },
    );

    const user = userEvent.setup();
    await user.press(screen.getByRole('radio'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('reorders via move buttons', async () => {
    const onMoveUp = jest.fn();
    await render(
      <ChoiceCard
        title="Shower"
        iconName="shower-head"
        selected={false}
        onPress={() => {}}
        onMoveUp={onMoveUp}
        moveUpLabel="Move up"
      />,
      { wrapper: Wrapper },
    );

    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'Move up' }));
    expect(onMoveUp).toHaveBeenCalledTimes(1);
  });
});
