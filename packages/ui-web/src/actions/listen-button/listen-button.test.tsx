import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { describe, expect, it, vi } from 'vitest';
import { ListenButton } from './listen-button';

describe('ListenButton', () => {
  it('exposes its label and calls onPress', async () => {
    const onPress = vi.fn();
    render(<ListenButton accessibilityLabel="Listen" onPress={onPress} />);

    await userEvent.click(screen.getByRole('button', { name: 'Listen' }));
    expect(onPress).toHaveBeenCalledOnce();
  });

  it('has no accessibility violations', async () => {
    const { container } = render(<ListenButton accessibilityLabel="Listen" onPress={() => {}} />);
    expect(await axe.run(container)).toHaveNoViolations();
  });
});
