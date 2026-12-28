import type { ReactNode } from 'react';
import { render, screen, userEvent } from '@testing-library/react-native';
import { resolveTheme } from '@app/tokens';
import { UiThemeProvider } from '../../theme/ui-theme-provider';
import { TabBar } from './tab-bar';

const theme = resolveTheme();

function Wrapper({ children }: { children: ReactNode }) {
  return <UiThemeProvider theme={theme}>{children}</UiThemeProvider>;
}

const items = [
  { key: 'home', label: 'Home', iconName: 'home' },
  { key: 'tasks', label: 'Tasks', iconName: 'check', badgeLabel: '3' },
  { key: 'rewards', label: 'Rewards', iconName: 'gift' },
];

describe('TabBar', () => {
  it('marks the active item as selected', async () => {
    await render(
      <TabBar items={items} activeKey="tasks" onChange={() => {}} accessibilityLabel="Main" />,
      { wrapper: Wrapper },
    );

    const tab = screen.getByRole('tab', { name: 'Tasks' });
    expect(tab.props.accessibilityState).toEqual({ selected: true });
  });

  it('calls onChange with the pressed item key', async () => {
    const onChange = jest.fn();
    await render(
      <TabBar items={items} activeKey="home" onChange={onChange} accessibilityLabel="Main" />,
      {
        wrapper: Wrapper,
      },
    );

    const user = userEvent.setup();
    await user.press(screen.getByRole('tab', { name: 'Rewards' }));
    expect(onChange).toHaveBeenCalledWith('rewards');
  });

  it('renders the badge label', async () => {
    await render(
      <TabBar items={items} activeKey="home" onChange={() => {}} accessibilityLabel="Main" />,
      { wrapper: Wrapper },
    );
    expect(screen.getByText('3')).toBeTruthy();
  });

  it('says what the badge counts', async () => {
    await render(
      <TabBar
        items={[
          {
            key: 'queue',
            label: 'Queue',
            iconName: 'check',
            badgeLabel: '3',
            badgeDescription: 'waiting',
          },
        ]}
        activeKey="queue"
        onChange={() => {}}
        accessibilityLabel="Main"
      />,
      { wrapper: Wrapper },
    );
    expect(screen.getByRole('tab', { name: 'Queue, 3 waiting' })).toBeTruthy();
  });
});
