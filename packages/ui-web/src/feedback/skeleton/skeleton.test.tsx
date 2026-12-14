import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Skeleton } from './skeleton';

describe('Skeleton', () => {
  it('is hidden from assistive technology', () => {
    const { container } = render(<Skeleton shape="rect" />);
    const skeleton = container.firstElementChild;
    expect(skeleton?.getAttribute('aria-hidden')).toBe('true');
  });

  it('applies numeric dimensions as pixels', () => {
    const { getByTestId } = render(<Skeleton shape="rect" width={120} height={48} testID="sk" />);
    const skeleton = getByTestId('sk');
    expect(skeleton.style.width).toBe('120px');
    expect(skeleton.style.height).toBe('48px');
  });

  it('applies string dimensions as-is', () => {
    const { getByTestId } = render(<Skeleton shape="text" width="60%" testID="sk" />);
    expect(getByTestId('sk').style.width).toBe('60%');
  });
});
