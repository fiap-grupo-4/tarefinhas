import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { describe, expect, it, vi } from 'vitest';
import { StepList } from './step-list';

const steps = [
  { id: 'a', label: 'Wet the toothbrush', done: true },
  { id: 'b', label: 'Brush for two minutes', done: false },
  { id: 'c', label: 'Rinse', done: false },
];

describe('StepList', () => {
  it('renders steps inside a labelled list', () => {
    render(<StepList steps={steps} accessibilityLabel="Task steps" />);

    expect(screen.getByRole('list', { name: 'Task steps' })).toBeDefined();
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
  });

  it('marks the current step', () => {
    render(<StepList steps={steps} currentStepId="b" accessibilityLabel="Task steps" />);

    const current = screen.getByText('Brush for two minutes').closest('[aria-current]');
    expect(current?.getAttribute('aria-current')).toBe('step');
  });

  it('toggles a step when pressed', async () => {
    const onToggleStep = vi.fn();
    render(
      <StepList steps={steps} onToggleStep={onToggleStep} accessibilityLabel="Task steps" />,
    );

    await userEvent.click(screen.getByRole('button', { name: /rinse/i }));
    expect(onToggleStep).toHaveBeenCalledWith('c');
  });

  it('exposes pressed state for done steps', () => {
    render(
      <StepList steps={steps} onToggleStep={() => {}} accessibilityLabel="Task steps" />,
    );

    const done = screen.getByRole('button', { name: /wet the toothbrush/i });
    expect(done.getAttribute('aria-pressed')).toBe('true');
  });

  it('has no accessibility violations', async () => {
    const { container } = render(<StepList steps={steps} accessibilityLabel="Task steps" />);
    expect(await axe.run(container)).toHaveNoViolations();
  });
});
