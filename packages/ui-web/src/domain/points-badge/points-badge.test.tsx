import { render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { describe, expect, it } from 'vitest';
import { PointsBadge } from './points-badge';

describe('PointsBadge', () => {
  it('shows the points value with an accessible name', () => {
    render(<PointsBadge points={120} accessibilityLabel="120 points" />);
    expect(screen.getByRole('img', { name: '120 points' })).toBeDefined();
    expect(screen.getByText('120')).toBeDefined();
  });

  it('has no accessibility violations', async () => {
    const { container } = render(<PointsBadge points={120} accessibilityLabel="120 points" />);
    expect(await axe.run(container)).toHaveNoViolations();
  });
});
