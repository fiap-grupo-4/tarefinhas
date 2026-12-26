import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { describe, expect, it, vi } from 'vitest';
import { ErrorState } from './error-state';

describe('ErrorState', () => {
  it('announces the message and retries', async () => {
    const onAction = vi.fn();
    const { container } = render(
      <ErrorState message="Could not open now." actionLabel="Try again" onAction={onAction} />,
    );

    expect(screen.getByRole('alert').textContent).toContain('Could not open now.');
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onAction).toHaveBeenCalledOnce();
    expect(await axe.run(container)).toHaveNoViolations();
  });
});
