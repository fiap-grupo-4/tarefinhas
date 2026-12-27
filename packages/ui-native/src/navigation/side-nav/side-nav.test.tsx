import type { ReactNode } from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { resolveTheme } from '@app/tokens';
import { UiThemeProvider } from '../../theme/ui-theme-provider';
import { SideNav } from './side-nav';

const theme = resolveTheme({}, {}, 'guardian');

function Wrapper({ children }: { children: ReactNode }) {
  return <UiThemeProvider theme={theme}>{children}</UiThemeProvider>;
}

const groups = [
  {
    key: 'day',
    label: 'Day to day',
    items: [
      { key: 'dashboard', label: 'Dashboard', iconName: 'layout-dashboard' },
      {
        key: 'queue',
        label: 'Confirmations',
        iconName: 'circle-check',
        count: 3,
        countLabel: 'waiting',
      },
    ],
  },
];

describe('SideNav', () => {
  it('changes selection and labels counters', async () => {
    const onChange = jest.fn();
    await render(
      <SideNav
        groups={groups}
        activeKey="dashboard"
        onChange={onChange}
        accessibilityLabel="Guardians"
      />,
      { wrapper: Wrapper },
    );
    fireEvent.press(screen.getByLabelText('Confirmations, 3 waiting'));
    expect(onChange).toHaveBeenCalledWith('queue');
  });
});
