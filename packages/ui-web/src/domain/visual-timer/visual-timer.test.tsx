import { render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { describe, expect, it } from 'vitest';
import { VisualTimer } from './visual-timer';

describe('VisualTimer', () => {
  it('exposes timer semantics with label and values', () => {
    render(
      <VisualTimer totalSeconds={120} remainingSeconds={60} label="Time left" valueText="1 min" />,
    );

    const timer = screen.getByRole('progressbar', { name: 'Time left' });
    expect(timer.getAttribute('aria-valuemin')).toBe('0');
    expect(timer.getAttribute('aria-valuemax')).toBe('120');
    expect(timer.getAttribute('aria-valuenow')).toBe('60');
    expect(timer.getAttribute('aria-valuetext')).toBe('1 min');
  });

  it('clamps remaining time to the total', () => {
    render(
      <VisualTimer totalSeconds={120} remainingSeconds={180} label="Time left" valueText="2 min" />,
    );
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('120');
  });

  it('has no accessibility violations', async () => {
    const { container } = render(
      <VisualTimer totalSeconds={120} remainingSeconds={60} label="Time left" valueText="1 min" />,
    );
    expect(await axe.run(container)).toHaveNoViolations();
  });
});
