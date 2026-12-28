import { describe, expect, it } from 'vitest';
import { guardianPushFor, localTimeIn, validateDigestTime } from '.';

describe('Quiet hours', () => {
  const silentAt = (quietHours: { start: string; end: string } | null, localTime: string) =>
    guardianPushFor({ quietHours, localTime }).silent;

  it('is never silent without quiet hours', () => {
    expect(silentAt(null, '03:00')).toBe(false);
  });

  it('includes the start and excludes the end', () => {
    const window = { start: '13:00', end: '14:00' };
    expect(silentAt(window, '12:59')).toBe(false);
    expect(silentAt(window, '13:00')).toBe(true);
    expect(silentAt(window, '13:59')).toBe(true);
    expect(silentAt(window, '14:00')).toBe(false);
  });

  it('handles windows that cross midnight', () => {
    const window = { start: '21:00', end: '07:00' };
    expect(silentAt(window, '20:59')).toBe(false);
    expect(silentAt(window, '21:00')).toBe(true);
    expect(silentAt(window, '00:00')).toBe(true);
    expect(silentAt(window, '06:59')).toBe(true);
    expect(silentAt(window, '07:00')).toBe(false);
    expect(silentAt(window, '12:00')).toBe(false);
  });

  it('reads the wall clock of the family timezone', () => {
    const instant = new Date('2026-12-27T02:05:00Z');
    expect(localTimeIn('America/Sao_Paulo', instant)).toBe('23:05');
    expect(localTimeIn('UTC', new Date('2026-12-27T00:00:00Z'))).toBe('00:00');
  });
});

describe('Digest time', () => {
  it('accepts full hours and null', () => {
    for (const value of [null, '00:00', '18:00', '23:00']) {
      expect(validateDigestTime(value)).toEqual({ success: true, data: value });
    }
  });

  it('rejects anything else, because the digest job runs hourly', () => {
    for (const value of ['18:30', '24:00', '8:00', '18:00:00', '', 'noon', undefined, 18]) {
      expect(validateDigestTime(value)).toMatchObject({
        success: false,
        error: { code: 'INVALID_DIGEST_TIME' },
      });
    }
  });
});
