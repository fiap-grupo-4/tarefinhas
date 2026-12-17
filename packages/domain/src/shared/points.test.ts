import { describe, expect, it } from 'vitest';
import { createPoints } from './points';

describe('Points', () => {
  it.each([0, 1, 100])('accepts %i points', (value) => {
    const result = createPoints(value);
    expect(result.success).toBe(true);
  });

  it.each([-1, 101, 1.5, Number.NaN])('rejects %s points', (value) => {
    const result = createPoints(value);
    expect(result).toMatchObject({ success: false, error: { code: 'INVALID_POINTS' } });
  });
});
