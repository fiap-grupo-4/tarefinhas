import { render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { describe, expect, it } from 'vitest';
import { ProgressBar } from './progress-bar';

describe('ProgressBar', () => {
  it('exposes progressbar semantics with label and values', () => {
    render(<ProgressBar value={3} max={5} label="Tasks done" valueText="3 of 5" />);

    const bar = screen.getByRole('progressbar', { name: 'Tasks done' });
    expect(bar.getAttribute('aria-valuemin')).toBe('0');
    expect(bar.getAttribute('aria-valuemax')).toBe('5');
    expect(bar.getAttribute('aria-valuenow')).toBe('3');
    expect(bar.getAttribute('aria-valuetext')).toBe('3 of 5');
  });

  it('clamps value above max', () => {
    render(<ProgressBar value={9} max={5} label="Tasks done" />);
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('5');
  });

  it('has no accessibility violations', async () => {
    const { container } = render(<ProgressBar value={3} max={5} label="Tasks done" />);
    expect(await axe.run(container)).toHaveNoViolations();
  });
});
