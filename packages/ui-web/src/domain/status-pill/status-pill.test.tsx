import { render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { describe, expect, it } from 'vitest';
import { StatusPill } from './status-pill';

describe('StatusPill', () => {
  it('renders the status label', () => {
    render(<StatusPill status="APPROVED" label="Approved" />);
    expect(screen.getByText('Approved')).toBeDefined();
  });

  it('covers every occurrence status', () => {
    const statuses = [
      'PENDING',
      'IN_PROGRESS',
      'SUBMITTED',
      'APPROVED',
      'RETURNED',
      'NOT_DONE',
    ] as const;
    for (const status of statuses) {
      const { unmount } = render(<StatusPill status={status} label={status} />);
      expect(screen.getByText(status)).toBeDefined();
      unmount();
    }
  });

  it('has no accessibility violations', async () => {
    const { container } = render(<StatusPill status="APPROVED" label="Approved" />);
    expect(await axe.run(container)).toHaveNoViolations();
  });
});
