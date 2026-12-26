import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { describe, expect, it, vi } from 'vitest';
import { IconPicker } from './icon-picker';

const options = ['star', 'gift', 'book-open'] as const;

describe('IconPicker', () => {
  it('marks the selected icon as checked in a labelled group', () => {
    render(
      <IconPicker label="Task icon" value="star" options={[...options]} onValueChange={() => {}} />,
    );

    expect(screen.getByRole('radiogroup', { name: 'Task icon' })).toBeDefined();
    expect(screen.getByRole('radio', { name: 'star' }).getAttribute('aria-checked')).toBe('true');
    expect(screen.getByRole('radio', { name: 'gift' }).getAttribute('aria-checked')).toBe('false');
  });

  it('calls onValueChange when an icon is picked', async () => {
    const onValueChange = vi.fn();
    render(
      <IconPicker
        label="Task icon"
        value="star"
        options={[...options]}
        onValueChange={onValueChange}
      />,
    );

    await userEvent.click(screen.getByRole('radio', { name: 'gift' }));
    expect(onValueChange).toHaveBeenCalledWith('gift');
  });

  it('has no accessibility violations', async () => {
    const { container } = render(
      <IconPicker label="Task icon" value="star" options={[...options]} onValueChange={() => {}} />,
    );
    expect(await axe.run(container)).toHaveNoViolations();
  });
});
