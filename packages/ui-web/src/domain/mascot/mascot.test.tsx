import { render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { describe, expect, it } from 'vitest';
import { Mascot } from './mascot';

describe('Mascot', () => {
  it('is decorative without a label', () => {
    const { container } = render(<Mascot pose="hello" />);
    expect(container.firstElementChild?.getAttribute('aria-hidden')).toBe('true');
  });

  it('exposes an image when labelled', async () => {
    const { container } = render(<Mascot pose="happy" accessibilityLabel="Tico is happy" />);
    expect(screen.getByRole('img', { name: 'Tico is happy' })).toBeTruthy();
    expect(await axe.run(container)).toHaveNoViolations();
  });
});
