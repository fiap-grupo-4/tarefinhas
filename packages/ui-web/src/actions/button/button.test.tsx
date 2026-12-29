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

  it.each(['loading', 'busy'] as const)(
    'stays focusable and ignores a press while %s',
    async (running) => {
      const onPress = vi.fn();
      render(<Button label="Save" onPress={onPress} {...{ [running]: true }} />);

      const button = screen.getByRole('button', { name: 'Save' }) as HTMLButtonElement;
      expect(button.disabled).toBe(false);
      expect(button.getAttribute('aria-disabled')).toBe('true');
      expect(button.getAttribute('aria-busy')).toBe('true');
      await userEvent.tab();
      await userEvent.keyboard('{Enter} ');
      await userEvent.click(button);
      expect(document.activeElement).toBe(button);
      expect(onPress).not.toHaveBeenCalled();
    },
  );

  it('does not let Enter in a field submit again while loading', async () => {
    const onSubmit = vi.fn((event: { preventDefault(): void }) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <input aria-label="Name" />
        <Button submit label="Save" loading />
      </form>,
    );

    await userEvent.type(screen.getByRole('textbox', { name: 'Name' }), 'Ana{Enter}');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('can be blocked while another action runs, without saying it is the one running', async () => {
    const onPress = vi.fn();
    render(<Button label="Save" onPress={onPress} blocked />);

    const button = screen.getByRole('button', { name: 'Save' }) as HTMLButtonElement;
    expect(button.disabled).toBe(false);
    expect(button.getAttribute('aria-disabled')).toBe('true');
    expect(button.getAttribute('aria-busy')).toBeNull();
    await userEvent.click(button);
    expect(onPress).not.toHaveBeenCalled();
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
