import { describe, expect, it } from 'vitest';
import { iconNames } from './names';

describe('icon catalog', () => {
  it('has unique names for interface and task icons', () => {
    expect(new Set(iconNames).size).toBe(iconNames.length);
    expect(iconNames.length).toBeGreaterThanOrEqual(60);
    expect(iconNames).toContain('check');
    expect(iconNames).toContain('school');
    expect(iconNames).toContain('sunrise');
    expect(iconNames).toContain('volume-2');
  });
});

describe('illustrations', () => {
  it('has four mascot poses and four skill levels', async () => {
    const { levelIllustrations, mascotPoses } = await import('./illustrations');
    expect(Object.keys(mascotPoses)).toEqual(['hello', 'happy', 'resting', 'pointing']);
    expect(Object.keys(levelIllustrations)).toHaveLength(4);
  });
});

describe('timerSlicePath', () => {
  it('draws nothing when empty and a quarter slice at 25%', async () => {
    const { timerSlicePath } = await import('./illustrations');
    expect(timerSlicePath(0)).toBe('');
    expect(timerSlicePath(0.25)).toBe('M48 48L48 4A44 44 0 0 1 92.00 48.00Z');
  });
});
