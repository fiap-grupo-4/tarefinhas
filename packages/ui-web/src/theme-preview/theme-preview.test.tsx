import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ThemePreview } from './theme-preview';

describe('ThemePreview', () => {
  it('renders title and description', () => {
    render(<ThemePreview title="Hello" description="World" />);
    expect(screen.getByRole('heading', { name: 'Hello' })).toBeDefined();
    expect(screen.getByText('World')).toBeDefined();
  });
});
