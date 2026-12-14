import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { describe, expect, it, vi } from 'vitest';
import { EmptyState } from './empty-state';

describe('EmptyState', () => {
  it('renders title and description', () => {
    render(
      <EmptyState
        title="No tasks yet"
        description="Create the first task for today"
        iconName="notebook-pen"
      />,
    );

    expect(screen.getByText('No tasks yet')).toBeDefined();
    expect(screen.getByText('Create the first task for today')).toBeDefined();
  });

  it('calls onAction from the action button', async () => {
    const onAction = vi.fn();
    render(
      <EmptyState
        title="No tasks yet"
        iconName="notebook-pen"
        actionLabel="Create task"
        onAction={onAction}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Create task' }));
    expect(onAction).toHaveBeenCalledOnce();
  });

  it('has no accessibility violations', async () => {
    const { container } = render(
      <EmptyState title="No tasks yet" description="Create one" iconName="notebook-pen" />,
    );
    expect(await axe.run(container)).toHaveNoViolations();
  });
});
