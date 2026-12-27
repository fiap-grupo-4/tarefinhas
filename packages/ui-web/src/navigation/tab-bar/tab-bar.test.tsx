import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { describe, expect, it, vi } from 'vitest';
import { TabBar } from './tab-bar';

const items = [
  { key: 'home', label: 'Home', iconName: 'home' },
  { key: 'tasks', label: 'Tasks', iconName: 'check', badgeLabel: '3' },
  { key: 'rewards', label: 'Rewards', iconName: 'gift' },
];

describe('TabBar', () => {
  it('renders a labelled navigation landmark', () => {
    render(<TabBar items={items} activeKey="home" onChange={() => {}} accessibilityLabel="Main" />);
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeDefined();
  });

  it('marks the active item with aria-current', () => {
    render(
      <TabBar items={items} activeKey="tasks" onChange={() => {}} accessibilityLabel="Main" />,
    );

    expect(screen.getByRole('button', { name: /tasks/i }).getAttribute('aria-current')).toBe(
      'page',
    );
    expect(screen.getByRole('button', { name: 'Home' }).getAttribute('aria-current')).toBeNull();
  });

  it('calls onChange with the pressed item key', async () => {
    const onChange = vi.fn();
    render(<TabBar items={items} activeKey="home" onChange={onChange} accessibilityLabel="Main" />);

    await userEvent.click(screen.getByRole('button', { name: /rewards/i }));
    expect(onChange).toHaveBeenCalledWith('rewards');
  });

  it('renders the badge label', () => {
    render(<TabBar items={items} activeKey="home" onChange={() => {}} accessibilityLabel="Main" />);
    expect(screen.getByText('3')).toBeDefined();
  });

  it('has no accessibility violations', async () => {
    const { container } = render(
      <TabBar items={items} activeKey="home" onChange={() => {}} accessibilityLabel="Main" />,
    );
    expect(await axe.run(container)).toHaveNoViolations();
  });
});
