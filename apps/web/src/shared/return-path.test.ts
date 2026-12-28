import { describe, expect, it } from 'vitest';
import { safeReturnPath } from './return-path';

describe('safeReturnPath', () => {
  it('keeps a path of this application', () => {
    expect(safeReturnPath('/tarefas?crianca=1')).toBe('/tarefas?crianca=1');
    expect(safeReturnPath('/convite/abc')).toBe('/convite/abc');
  });

  it.each([
    null,
    undefined,
    '',
    'https://evil.example.com',
    '//evil.example.com',
    '/\\evil.example.com',
    'javascript:alert(1)',
    'painel',
    '/\t/evil.example.com',
    '/\n//evil.example.com',
  ])('refuses %j', (value) => {
    expect(safeReturnPath(value)).toBeUndefined();
  });

  // Each of these normalises to "//evil.example", which a browser reads as another site.
  it.each([
    '/.//evil.example/x',
    '/..//evil.example',
    '/%2e//evil.example',
    '/convite/..//evil.example',
  ])('refuses %s', (value) => {
    expect(safeReturnPath(value)).toBeUndefined();
  });

  it('answers the path as the browser will read it', () => {
    expect(safeReturnPath('/convite/../tarefas?a=1#b')).toBe('/tarefas?a=1#b');
  });
});
