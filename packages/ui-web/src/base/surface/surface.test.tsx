import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Surface } from './surface';

describe('Surface', () => {
  it('renders children', () => {
    render(<Surface>Hello</Surface>);
    expect(screen.getByText('Hello')).toBeDefined();
  });
});
