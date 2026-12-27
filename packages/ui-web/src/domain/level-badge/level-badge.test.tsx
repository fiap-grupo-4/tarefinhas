import { render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { describe, expect, it } from 'vitest';
import { LevelBadge } from './level-badge';

describe('LevelBadge', () => {
  it('always shows the level name next to the art', async () => {
    const { container } = render(<LevelBadge level={2} label="Practicing" />);
    expect(screen.getByText('Practicing')).toBeTruthy();
    expect(container.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    expect(await axe.run(container)).toHaveNoViolations();
  });
});
