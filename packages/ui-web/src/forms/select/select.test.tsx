import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { describe, expect, it, vi } from 'vitest';
import { Select } from './select';

const options = [
  { label: 'Morning', value: 'MORNING' },
  { label: 'Afternoon', value: 'AFTERNOON' },
];

describe('Select', () => {
  it('associates the label with the select', () => {
    render(<Select label="Period" options={options} onValueChange={() => {}} />);
    expect(screen.getByLabelText('Period')).toBeDefined();
  });

  it('calls onValueChange when an option is picked', async () => {
    const onValueChange = vi.fn();
    render(
      <Select label="Period" value="MORNING" options={options} onValueChange={onValueChange} />,
    );

    await userEvent.selectOptions(screen.getByLabelText('Period'), 'AFTERNOON');
    expect(onValueChange).toHaveBeenCalledWith('AFTERNOON');
  });

  it('has no accessibility violations', async () => {
    const { container } = render(
      <Select label="Period" value="MORNING" options={options} onValueChange={() => {}} />,
    );
    expect(await axe.run(container)).toHaveNoViolations();
  });
});
