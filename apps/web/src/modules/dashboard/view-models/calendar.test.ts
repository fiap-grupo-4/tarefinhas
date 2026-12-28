import { describe, expect, it } from 'vitest';
import { dayLabel, isIsoDay, localDay, minutesSince, weekRangeLabel } from './calendar';

describe('localDay', () => {
  it('reads the calendar day from the device fields, not from UTC', () => {
    expect(localDay(new Date(2030, 0, 5, 23, 30))).toBe('2030-01-05');
    expect(localDay(new Date(2030, 11, 31, 0, 5))).toBe('2030-12-31');
  });
});

describe('dayLabel', () => {
  it('names the day of the week and the date of an ISO day without shifting it', () => {
    expect(dayLabel('2030-01-05')).toMatch(/^sábado/);
    expect(dayLabel('2030-01-05')).toMatch(/05\/01|5\/1/);
  });
});

describe('weekRangeLabel', () => {
  it('shows the first and the last day of the week', () => {
    expect(weekRangeLabel('2030-01-06', '2030-01-12')).toBe('6 jan a 12 jan');
  });

  it('keeps the month of each end when the week crosses a month', () => {
    expect(weekRangeLabel('2030-01-28', '2030-02-03')).toBe('28 jan a 3 fev');
  });
});

describe('minutesSince', () => {
  it('counts whole minutes and never shows less than one', () => {
    const now = new Date('2030-01-05T12:00:00Z');
    expect(minutesSince('2030-01-05T11:58:00Z', now)).toBe(2);
    expect(minutesSince('2030-01-05T11:59:50Z', now)).toBe(1);
  });
});

describe('isIsoDay', () => {
  it('accepts a real day of a sane year', () => {
    expect(isIsoDay('2030-01-09')).toBe(true);
  });

  it('refuses a month or a day that does not exist, and a year out of range', () => {
    expect(isIsoDay('2030-13-01')).toBe(false);
    expect(isIsoDay('2030-00-00')).toBe(false);
    expect(isIsoDay('2030-02-30')).toBe(false);
    expect(isIsoDay('9999-12-31')).toBe(false);
  });
});
