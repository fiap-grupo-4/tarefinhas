import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { describe, expect, it, vi } from 'vitest';
import { Switch } from './switch';

describe('Switch', () => {
  it('exposes switch role with checked state and label', () => {
    render(<Switch label="Sounds" value={true} onValueChange={() => {}} />);

    const control = screen.getByRole('switch', { name: 'Sounds' });
    expect(control.getAttribute('aria-checked')).toBe('true');
  });

  it('calls onValueChange when toggled', async () => {
    const onValueChange = vi.fn();
    render(<Switch label="Sounds" value={false} onValueChange={onValueChange} />);

    await userEvent.click(screen.getByRole('switch', { name: 'Sounds' }));
    expect(onValueChange).toHaveBeenCalledWith(true);
  });

  it('has no accessibility violations', async () => {
    const { container } = render(<Switch label="Sounds" value={false} onValueChange={() => {}} />);
    expect(await axe.run(container)).toHaveNoViolations();
  });
});
