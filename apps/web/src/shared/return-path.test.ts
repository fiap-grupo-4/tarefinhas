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
});
