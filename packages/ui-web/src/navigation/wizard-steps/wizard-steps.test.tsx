import { render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { describe, expect, it } from 'vitest';
import { WizardSteps } from './wizard-steps';

const steps = [
  { id: 'child', label: 'Child', state: 'done' as const, stateLabel: 'done' },
  { id: 'routine', label: 'Routine', state: 'current' as const, stateLabel: 'current step' },
  { id: 'review', label: 'Review', state: 'upcoming' as const },
];

describe('WizardSteps', () => {
  it('marks the current step', async () => {
    const { container } = render(<WizardSteps steps={steps} accessibilityLabel="Setup steps" />);
    const list = screen.getByRole('list', { name: 'Setup steps' });
    expect(list.querySelector('[aria-current="step"]')?.textContent).toContain('Routine');
    expect(await axe.run(container)).toHaveNoViolations();
  });
});
