import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { describe, expect, it, vi } from 'vitest';
import { Checkbox } from './checkbox';

describe('Checkbox', () => {
  it('associates the label with the checkbox', () => {
    render(<Checkbox label="Done" checked={false} onCheckedChange={() => {}} />);
    expect(screen.getByLabelText('Done')).toBeDefined();
  });

  it('calls onCheckedChange when toggled', async () => {
    const onCheckedChange = vi.fn();
    render(<Checkbox label="Done" checked={false} onCheckedChange={onCheckedChange} />);

    await userEvent.click(screen.getByLabelText('Done'));
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });

  it('has no accessibility violations', async () => {
    const { container } = render(
      <Checkbox label="Done" checked={false} onCheckedChange={() => {}} />,
    );
    expect(await axe.run(container)).toHaveNoViolations();
  });
});
