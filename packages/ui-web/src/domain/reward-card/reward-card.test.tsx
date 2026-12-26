import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { describe, expect, it, vi } from 'vitest';
import { RewardCard } from './reward-card';

describe('RewardCard', () => {
  it('renders title and cost label', () => {
    render(
      <RewardCard
        title="Movie night"
        cost={100}
        costLabel="100 pts"
        requestLabel="Ask"
        onRequest={() => {}}
      />,
    );

    expect(screen.getByText('Movie night')).toBeDefined();
    expect(screen.getByText('100 pts')).toBeDefined();
  });

  it('calls onRequest from the request button', async () => {
    const onRequest = vi.fn();
    render(
      <RewardCard
        title="Movie night"
        cost={100}
        costLabel="100 pts"
        requestLabel="Ask"
        onRequest={onRequest}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Ask' }));
    expect(onRequest).toHaveBeenCalledOnce();
  });

  it('disables the request button when disabled', () => {
    render(
      <RewardCard
        title="Movie night"
        cost={100}
        costLabel="100 pts"
        missingLabel="Missing 40 pts"
        requestLabel="Ask"
        onRequest={() => {}}
        disabled
      />,
    );

    expect(screen.getByRole('button', { name: 'Ask' }).hasAttribute('disabled')).toBe(true);
    expect(screen.getByText('Missing 40 pts')).toBeDefined();
  });

  it('has no accessibility violations', async () => {
    const { container } = render(
      <RewardCard
        title="Movie night"
        cost={100}
        costLabel="100 pts"
        requestLabel="Ask"
        onRequest={() => {}}
      />,
    );
    expect(await axe.run(container)).toHaveNoViolations();
  });
});
