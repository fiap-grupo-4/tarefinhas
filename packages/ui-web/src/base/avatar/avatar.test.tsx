import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Avatar } from './avatar';

describe('Avatar', () => {
  it('shows initials from the name', () => {
    render(<Avatar name="Lia Silva" />);
    expect(screen.getByText('LS')).toBeDefined();
  });

  it('announces the name', () => {
    render(<Avatar name="Lia Silva" />);
    expect(screen.getByLabelText('Lia Silva')).toBeDefined();
  });
});
