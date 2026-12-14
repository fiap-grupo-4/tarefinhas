import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Toast } from './toast';

describe('Toast', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: false });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('announces the message in a status live region', () => {
    render(<Toast message="Task approved" tone="success" />);

    const toast = screen.getByRole('status');
    expect(toast.getAttribute('aria-live')).toBe('polite');
    expect(toast.textContent).toContain('Task approved');
  });

  it('uses alert role for danger tone', () => {
    render(<Toast message="Something failed" tone="danger" />);
    expect(screen.getByRole('alert')).toBeDefined();
  });

  it('auto dismisses after durationMs', () => {
    const onDismiss = vi.fn();
    render(<Toast message="Saved" tone="success" durationMs={4000} onDismiss={onDismiss} />);

    vi.advanceTimersByTime(4000);
    expect(onDismiss).toHaveBeenCalledOnce();
  });

  it('does not schedule dismissal without durationMs', () => {
    const onDismiss = vi.fn();
    render(<Toast message="Saved" tone="success" onDismiss={onDismiss} />);

    vi.advanceTimersByTime(10000);
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('calls onAction from the action button', async () => {
    vi.useRealTimers();
    const onAction = vi.fn();
    render(<Toast message="Saved" tone="info" actionLabel="Undo" onAction={onAction} />);

    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(onAction).toHaveBeenCalledOnce();
  });

  it('has no accessibility violations', async () => {
    vi.useRealTimers();
    const { container } = render(<Toast message="Task approved" tone="success" />);
    expect(await axe.run(container)).toHaveNoViolations();
  });
});
