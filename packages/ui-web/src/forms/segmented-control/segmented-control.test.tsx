import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { describe, expect, it, vi } from 'vitest';
import { SegmentedControl } from './segmented-control';

const options = [
  { label: 'One', value: 'ONE' },
  { label: 'Two', value: 'TWO' },
];

describe('SegmentedControl', () => {
  it('marks the selected option as checked in a labelled group', () => {
    render(
      <SegmentedControl label="Choice" value="ONE" options={options} onValueChange={() => {}} />,
    );

    const group = screen.getByRole('radiogroup', { name: 'Choice' });
    expect(group).toBeDefined();
    expect(screen.getByRole('radio', { name: 'One' }).getAttribute('aria-checked')).toBe('true');
    expect(screen.getByRole('radio', { name: 'Two' }).getAttribute('aria-checked')).toBe('false');
  });

  it('calls onValueChange when an option is picked', async () => {
    const onValueChange = vi.fn();
    render(
      <SegmentedControl
        label="Choice"
        value="ONE"
        options={options}
        onValueChange={onValueChange}
      />,
    );

    await userEvent.click(screen.getByRole('radio', { name: 'Two' }));
    expect(onValueChange).toHaveBeenCalledWith('TWO');
  });

  it('moves selection with arrow keys', async () => {
    const onValueChange = vi.fn();
    render(
      <SegmentedControl
        label="Choice"
        value="ONE"
        options={options}
        onValueChange={onValueChange}
      />,
    );

    screen.getByRole('radio', { name: 'One' }).focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(onValueChange).toHaveBeenCalledWith('TWO');
  });

  it('has no accessibility violations', async () => {
    const { container } = render(
      <SegmentedControl label="Choice" value="ONE" options={options} onValueChange={() => {}} />,
    );
    expect(await axe.run(container)).toHaveNoViolations();
  });
});
