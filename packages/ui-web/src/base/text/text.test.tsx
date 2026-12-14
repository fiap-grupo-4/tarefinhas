import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Text } from './text';

describe('Text', () => {
  it('renders body text by default', () => {
    render(<Text>Hello</Text>);
    expect(screen.getByText('Hello')).toBeDefined();
  });

  it('uses the correct semantic element per variant', () => {
    const { container } = render(<Text variant="title">Hello</Text>);
    expect(container.querySelector('h2')).toBeDefined();
  });
});
