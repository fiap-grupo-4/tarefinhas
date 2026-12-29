// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useNow } from './use-now';

describe('useNow', () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date(2030, 0, 6, 23, 59, 30) }));
  afterEach(() => vi.useRealTimers());

  it('moves past midnight within a minute, so the screen does not stay on yesterday', () => {
    const { result } = renderHook(() => useNow());
    expect(result.current.getDate()).toBe(6);
    act(() => vi.advanceTimersByTime(60_000));
    expect(result.current.getDate()).toBe(7);
  });
});
