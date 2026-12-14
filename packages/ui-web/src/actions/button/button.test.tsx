import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { describe, expect, it, vi } from 'vitest';
import { Button } from './button';

describe('Button', () => {
  it('renders the label and calls onPress', async () => {
    const onPress = vi.fn();
    render(<Button label="Save" onPress={onPress} />);

    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onPress).toHaveBeenCalledOnce();
  });

  it('does not call onPress when disabled', async () => {
    const onPress = vi.fn();
    render(<Button label="Save" onPress={onPress} disabled />);

    const button = screen.getByRole('button', { name: 'Save' }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    await userEvent.click(button);
    expect(onPress).not.toHaveBeenCalled();
  });

  it('marks the button as busy while loading', () => {
    render(<Button label="Save" onPress={() => {}} loading />);

    const button = screen.getByRole('button', { name: 'Save' }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    expect(button.getAttribute('aria-busy')).toBe('true');
  });

  it('supports icon-only usage with an accessible label', () => {
    render(<Button accessibilityLabel="Add task" iconName="plus" onPress={() => {}} />);

    expect(screen.getByRole('button', { name: 'Add task' })).toBeDefined();
  });

  it('has no accessibility violations', async () => {
    const { container } = render(<Button label="Save" onPress={() => {}} />);
    expect(await axe.run(container)).toHaveNoViolations();
  });
});
