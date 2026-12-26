import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { describe, expect, it, vi } from 'vitest';
import { TopBar } from './top-bar';

describe('TopBar', () => {
  it('renders the title as a heading', () => {
    render(<TopBar title="Today's tasks" />);
    expect(screen.getByRole('heading', { name: "Today's tasks" })).toBeDefined();
  });

  it('calls onBack from the back button', async () => {
    const onBack = vi.fn();
    render(<TopBar title="Task" onBack={onBack} backLabel="Go back" />);

    await userEvent.click(screen.getByRole('button', { name: 'Go back' }));
    expect(onBack).toHaveBeenCalledOnce();
  });

  it('renders action icon buttons', async () => {
    const onEdit = vi.fn();
    render(
      <TopBar
        title="Task"
        actions={[{ accessibilityLabel: 'Edit', iconName: 'pencil', onPress: onEdit }]}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Edit' }));
    expect(onEdit).toHaveBeenCalledOnce();
  });

  it('has no accessibility violations', async () => {
    const { container } = render(
      <TopBar title="Today's tasks" onBack={() => {}} backLabel="Back" />,
    );
    expect(await axe.run(container)).toHaveNoViolations();
  });
});
