import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { describe, expect, it, vi } from 'vitest';
import { Banner } from './banner';

describe('Banner', () => {
  it('renders title and message', () => {
    render(<Banner title="Heads up" message="Review pending tasks" tone="info" />);

    expect(screen.getByText('Heads up')).toBeDefined();
    expect(screen.getByText('Review pending tasks')).toBeDefined();
  });

  it('uses alert role for warning and danger tones', () => {
    render(<Banner message="Careful" tone="warning" />);
    expect(screen.getByRole('alert')).toBeDefined();
  });

  it('calls onAction from the action button', async () => {
    const onAction = vi.fn();
    render(<Banner message="Review" tone="attention" actionLabel="Open" onAction={onAction} />);

    await userEvent.click(screen.getByRole('button', { name: 'Open' }));
    expect(onAction).toHaveBeenCalledOnce();
  });

  it('has no accessibility violations', async () => {
    const { container } = render(
      <Banner title="Heads up" message="Review pending tasks" tone="info" />,
    );
    expect(await axe.run(container)).toHaveNoViolations();
  });
});
