import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { themes } from './themes';

function flatten(value: object, prefix = ''): string[] {
  return Object.entries(value).flatMap(([key, entry]) => {
    const name = prefix ? `${prefix}-${key}` : key;
    return typeof entry === 'object' && entry !== null
      ? flatten(entry, name)
      : [`--${name}`];
  });
}

describe('generated tokens', () => {
  const css = readFileSync(new URL('../dist/tokens.css', import.meta.url), 'utf8');
  const json = JSON.parse(readFileSync(new URL('../dist/tokens.json', import.meta.url), 'utf8')) as {
    themes: typeof themes;
  };

  it('generates CSS variables and JSON themes from the same source', () => {
    expect(Object.keys(json.themes)).toEqual(Object.keys(themes));
    for (const colors of Object.values(themes)) {
      for (const variable of flatten(colors, 'color')) {
        expect(css).toContain(variable);
      }
    }
  });

  it('contains all four theme combinations', () => {
    expect(css).toContain("[data-theme='light'][data-contrast='standard']");
    expect(css).toContain("[data-theme='dark'][data-contrast='standard']");
    expect(css).toContain("[data-theme='light'][data-contrast='high']");
    expect(css).toContain("[data-theme='dark'][data-contrast='high']");
  });
});
