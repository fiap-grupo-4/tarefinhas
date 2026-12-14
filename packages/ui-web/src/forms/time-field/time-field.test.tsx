import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { describe, expect, it, vi } from 'vitest';
import { TimeField } from './time-field';

describe('TimeField', () => {
  it('associates the label with the time input', () => {
    render(<TimeField label="Start" value="07:30" onValueChange={() => {}} />);
    expect(screen.getByLabelText('Start')).toBeDefined();
  });

  it('calls onValueChange when the time changes', async () => {
    const onValueChange = vi.fn();
    render(<TimeField label="Start" value="07:30" onValueChange={onValueChange} />);

    await userEvent.clear(screen.getByLabelText('Start'));
    await userEvent.type(screen.getByLabelText('Start'), '0830');
    expect(onValueChange).toHaveBeenCalled();
  });

  it('has no accessibility violations', async () => {
    const { container } = render(
      <TimeField label="Start" value="07:30" onValueChange={() => {}} />,
    );
    expect(await axe.run(container)).toHaveNoViolations();
  });
});
