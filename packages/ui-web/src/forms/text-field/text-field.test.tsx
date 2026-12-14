import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { describe, expect, it, vi } from 'vitest';
import { TextField } from './text-field';

describe('TextField', () => {
  it('associates the label with the input', () => {
    render(<TextField label="Name" value="" onChangeText={() => {}} />);
    expect(screen.getByLabelText('Name')).toBeDefined();
  });

  it('calls onChangeText when typing', async () => {
    const onChangeText = vi.fn();
    render(<TextField label="Name" value="" onChangeText={onChangeText} />);

    await userEvent.type(screen.getByLabelText('Name'), 'a');
    expect(onChangeText).toHaveBeenCalledWith('a');
  });

  it('announces errors', () => {
    render(<TextField label="Name" value="" onChangeText={() => {}} error="Required" />);

    const input = screen.getByLabelText('Name');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByRole('alert')).toBeDefined();
  });

  it('uses password type for secure entries', () => {
    render(<TextField label="PIN" value="" onChangeText={() => {}} secureTextEntry />);
    expect(screen.getByLabelText('PIN').getAttribute('type')).toBe('password');
  });

  it('has no accessibility violations', async () => {
    const { container } = render(<TextField label="Name" value="" onChangeText={() => {}} />);
    expect(await axe.run(container)).toHaveNoViolations();
  });
});
