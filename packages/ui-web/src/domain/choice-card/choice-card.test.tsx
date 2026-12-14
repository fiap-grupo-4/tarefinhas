import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { describe, expect, it, vi } from 'vitest';
import { ChoiceCard } from './choice-card';

describe('ChoiceCard', () => {
  it('exposes radio semantics with checked state', () => {
    render(<ChoiceCard title="Shower" iconName="shower-head" selected onPress={() => {}} />);

    const option = screen.getByRole('radio', { name: /shower/i });
    expect(option.getAttribute('aria-checked')).toBe('true');
  });

  it('selects on click and on Enter', async () => {
    const onPress = vi.fn();
    render(<ChoiceCard title="Shower" iconName="shower-head" selected={false} onPress={onPress} />);

    await userEvent.click(screen.getByRole('radio'));
    await userEvent.keyboard('{Enter}');
    expect(onPress).toHaveBeenCalled();
  });

  it('reorders via move buttons without selecting', async () => {
    const onMoveUp = vi.fn();
    const onPress = vi.fn();
    render(
      <ChoiceCard
        title="Shower"
        iconName="shower-head"
        selected={false}
        onPress={onPress}
        onMoveUp={onMoveUp}
        moveUpLabel="Move up"
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Move up' }));
    expect(onMoveUp).toHaveBeenCalledOnce();
    expect(onPress).not.toHaveBeenCalled();
  });

  it('has no accessibility violations', async () => {
    const { container } = render(
      <ChoiceCard title="Shower" iconName="shower-head" selected onPress={() => {}} />,
    );
    expect(await axe.run(container)).toHaveNoViolations();
  });
});
