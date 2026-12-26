import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { describe, expect, it, vi } from 'vitest';
import { SideNav } from './side-nav';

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
  {
    key: 'settings',
    items: [{ key: 'settings', label: 'Settings', iconName: 'sliders-horizontal' }],
  },
];

describe('SideNav', () => {
  it('marks the current item and changes selection', async () => {
    const onChange = vi.fn();
    render(
      <SideNav
        groups={groups}
        activeKey="dashboard"
        onChange={onChange}
        accessibilityLabel="Guardians"
      />,
    );

    expect(screen.getByRole('button', { name: 'Dashboard' }).getAttribute('aria-current')).toBe(
      'page',
    );
    await userEvent.click(screen.getByRole('button', { name: /Confirmations.*3.*waiting/ }));
    expect(onChange).toHaveBeenCalledWith('queue');
  });

  it('has no accessibility violations', async () => {
    const { container } = render(
      <SideNav
        groups={groups}
        activeKey="dashboard"
        onChange={() => {}}
        accessibilityLabel="Guardians"
      />,
    );
    expect(await axe.run(container)).toHaveNoViolations();
  });
});
