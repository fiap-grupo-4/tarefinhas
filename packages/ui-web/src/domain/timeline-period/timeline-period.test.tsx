import { render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { describe, expect, it } from 'vitest';
import { TimelinePeriod } from './timeline-period';

describe('TimelinePeriod', () => {
  it('renders label, summary and children', () => {
    render(
      <TimelinePeriod period="MORNING" label="Morning" summaryLabel="2 of 3 done">
        <p>Task list</p>
      </TimelinePeriod>,
    );

    expect(screen.getByRole('heading', { name: 'Morning' })).toBeDefined();
    expect(screen.getByText('2 of 3 done')).toBeDefined();
    expect(screen.getByText('Task list')).toBeDefined();
  });

  it('has no accessibility violations', async () => {
    const { container } = render(<TimelinePeriod period="NIGHT" label="Night" />);
    expect(await axe.run(container)).toHaveNoViolations();
  });
});
