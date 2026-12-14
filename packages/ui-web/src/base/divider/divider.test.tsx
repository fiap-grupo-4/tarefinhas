import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Divider } from './divider';

describe('Divider', () => {
  it('renders an hr', () => {
    const { container } = render(<Divider />);
    expect(container.querySelector('hr')).toBeDefined();
  });
});
