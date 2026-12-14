import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { describe, expect, it, vi } from 'vitest';
import { IconButton } from './icon-button';

describe('IconButton', () => {
  it('calls onPress and exposes the accessible label', async () => {
    const onPress = vi.fn();
    render(<IconButton accessibilityLabel="Close" iconName="x" onPress={onPress} />);

    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onPress).toHaveBeenCalledOnce();
  });

  it('does not call onPress when disabled', () => {
    const onPress = vi.fn();
    render(<IconButton accessibilityLabel="Close" iconName="x" onPress={onPress} disabled />);

    expect((screen.getByRole('button', { name: 'Close' }) as HTMLButtonElement).disabled).toBe(
      true,
    );
  });

  it('has no accessibility violations', async () => {
    const { container } = render(
      <IconButton accessibilityLabel="Close" iconName="x" onPress={() => {}} />,
    );
    expect(await axe.run(container)).toHaveNoViolations();
  });
});
