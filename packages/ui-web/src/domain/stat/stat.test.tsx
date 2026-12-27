import { render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { describe, expect, it } from 'vitest';
import { Stat } from './stat';

describe('Stat', () => {
  it('renders the value and label', async () => {
    const { container } = render(<Stat value={12} label="Done" tone="mint" />);
    expect(screen.getByText('12')).toBeTruthy();
    expect(screen.getByText('Done')).toBeTruthy();
    expect(await axe.run(container)).toHaveNoViolations();
  });

  it('can expose a group label', () => {
    render(<Stat value={3} label="Waiting" hero accessibilityLabel="3 waiting" />);
    expect(screen.getByRole('group', { name: '3 waiting' })).toBeTruthy();
  });
});
