import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Heading } from './heading';

describe('Heading', () => {
  it('renders the correct heading level', () => {
    const { container } = render(<Heading level={2}>Hello</Heading>);
    expect(container.querySelector('h2')).toBeDefined();
    expect(screen.getByText('Hello')).toBeDefined();
  });
});
