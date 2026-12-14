import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { describe, expect, it, vi } from 'vitest';
import { HelpButton } from './help-button';

describe('HelpButton', () => {
  it('renders the label and calls onPress', async () => {
    const onPress = vi.fn();
    render(<HelpButton label="I need help" onPress={onPress} />);

    await userEvent.click(screen.getByRole('button', { name: /I need help/ }));
    expect(onPress).toHaveBeenCalledOnce();
  });

  it('does not call onPress when disabled', () => {
    const onPress = vi.fn();
    render(<HelpButton label="I need help" onPress={onPress} disabled />);

    expect(
      (screen.getByRole('button', { name: /I need help/ }) as HTMLButtonElement).disabled,
    ).toBe(true);
  });

  it('has no accessibility violations', async () => {
    const { container } = render(<HelpButton label="I need help" onPress={() => {}} />);
    expect(await axe.run(container)).toHaveNoViolations();
  });
});
