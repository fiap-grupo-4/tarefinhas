import { render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { describe, expect, it } from 'vitest';
import { SkillMeter } from './skill-meter';

describe('SkillMeter', () => {
  it('renders name, level and progress', () => {
    render(
      <SkillMeter
        name="Reading"
        iconName="book-open"
        level={3}
        progress={40}
        max={100}
        valueText="40 of 100"
      />,
    );

    expect(screen.getByText('Reading')).toBeDefined();
    expect(screen.getByText('3')).toBeDefined();
    expect(screen.getByRole('progressbar', { name: 'Reading' })).toBeDefined();
  });

  it('has no accessibility violations', async () => {
    const { container } = render(
      <SkillMeter
        name="Reading"
        iconName="book-open"
        level={3}
        progress={40}
        max={100}
        valueText="40 of 100"
      />,
    );
    expect(await axe.run(container)).toHaveNoViolations();
  });
});
