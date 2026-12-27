import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { describe, expect, it, vi } from 'vitest';
import { TaskCard } from './task-card';

describe('TaskCard', () => {
  it('renders title, status pill and points', () => {
    render(
      <TaskCard
        title="Brush teeth"
        iconName="bath"
        status="PENDING"
        statusLabel="Pending"
        points={10}
        pointsLabel="+10 pts"
      />,
    );

    expect(screen.getByText('Brush teeth')).toBeDefined();
    expect(screen.getByText('Pending')).toBeDefined();
    expect(screen.getByText('+10 pts')).toBeDefined();
  });

  it('calls onPress when the card is clicked', async () => {
    const onPress = vi.fn();
    render(
      <TaskCard
        title="Brush teeth"
        iconName="bath"
        status="PENDING"
        statusLabel="Pending"
        onPress={onPress}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: /brush teeth/i }));
    expect(onPress).toHaveBeenCalledOnce();
  });

  it('calls onAction without triggering the card press', async () => {
    const onAction = vi.fn();
    const onPress = vi.fn();
    render(
      <TaskCard
        title="Brush teeth"
        iconName="bath"
        status="SUBMITTED"
        statusLabel="Submitted"
        actionLabel="Approve"
        onAction={onAction}
        onPress={onPress}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Approve' }));
    expect(onAction).toHaveBeenCalledOnce();
    expect(onPress).not.toHaveBeenCalled();
  });

  it('has no accessibility violations', async () => {
    const { container } = render(
      <TaskCard title="Brush teeth" iconName="bath" status="PENDING" statusLabel="Pending" />,
    );
    expect(await axe.run(container)).toHaveNoViolations();
  });
});
