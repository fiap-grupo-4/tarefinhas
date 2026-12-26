import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { describe, expect, it, vi } from 'vitest';
import { ListItem } from './list-item';

describe('ListItem', () => {
  it('renders title and description', () => {
    render(<ListItem title="Brush teeth" description="Morning routine" />);

    expect(screen.getByText('Brush teeth')).toBeDefined();
    expect(screen.getByText('Morning routine')).toBeDefined();
  });

  it('calls onPress when clicked', async () => {
    const onPress = vi.fn();
    render(<ListItem title="Brush teeth" onPress={onPress} />);

    await userEvent.click(screen.getByRole('button', { name: 'Brush teeth' }));
    expect(onPress).toHaveBeenCalledOnce();
  });

  it('renders without a button role when not pressable', () => {
    render(<ListItem title="Brush teeth" />);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('uses accessibilityLabel when provided', async () => {
    const onPress = vi.fn();
    render(<ListItem title="Ana" accessibilityLabel="Open Ana profile" onPress={onPress} />);
    expect(screen.getByRole('button', { name: 'Open Ana profile' })).toBeDefined();
  });

  it('has no accessibility violations', async () => {
    const { container } = render(
      <ListItem
        title="Brush teeth"
        description="Morning"
        leadingIconName="bath"
        onPress={() => {}}
      />,
    );
    expect(await axe.run(container)).toHaveNoViolations();
  });
});
