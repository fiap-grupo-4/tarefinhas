import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Icon } from './icon';

describe('Icon', () => {
  it('renders with an accessible label', () => {
    render(<Icon name="check" accessibilityLabel="Completed" />);
    expect(screen.getByLabelText('Completed')).toBeDefined();
  });
});
