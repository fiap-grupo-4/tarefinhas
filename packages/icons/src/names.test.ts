import { describe, expect, it } from 'vitest';
import { iconNames } from './names';

describe('icon catalog', () => {
  it('has unique names for interface and task icons', () => {
    expect(new Set(iconNames).size).toBe(iconNames.length);
    expect(iconNames.length).toBeGreaterThanOrEqual(60);
    expect(iconNames).toContain('check');
    expect(iconNames).toContain('school');
    expect(iconNames).toContain('sunrise');
  });
});
