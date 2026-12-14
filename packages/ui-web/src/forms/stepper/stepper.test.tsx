import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { describe, expect, it, vi } from 'vitest';
import { Stepper } from './stepper';

describe('Stepper', () => {
  it('increases and decreases the value within bounds', async () => {
    const onValueChange = vi.fn();
    render(<Stepper label="Points" value={2} min={0} max={3} onValueChange={onValueChange} />);

    await userEvent.click(screen.getByRole('button', { name: 'Increase Points' }));
    expect(onValueChange).toHaveBeenCalledWith(3);

    await userEvent.click(screen.getByRole('button', { name: 'Decrease Points' }));
    expect(onValueChange).toHaveBeenCalledWith(1);
  });

  it('disables buttons at the limits', () => {
    render(<Stepper label="Points" value={0} min={0} max={3} onValueChange={() => {}} />);

    expect(
      (screen.getByRole('button', { name: 'Decrease Points' }) as HTMLButtonElement).disabled,
    ).toBe(true);
    expect(
      (screen.getByRole('button', { name: 'Increase Points' }) as HTMLButtonElement).disabled,
    ).toBe(false);
  });

  it('has no accessibility violations', async () => {
    const { container } = render(
      <Stepper label="Points" value={2} onValueChange={() => {}} />,
    );
    expect(await axe.run(container)).toHaveNoViolations();
  });
});
