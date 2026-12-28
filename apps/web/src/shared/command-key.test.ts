// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useCommandKeys } from './command-key';

describe('useCommandKeys', () => {
  it('gives a retry of the same action the key of its first attempt', () => {
    const { result } = renderHook(() => useCommandKeys());
    const first = result.current.keyFor('approve:a,b');
    expect(result.current.keyFor('approve:a,b')).toBe(first);
  });

  it('gives a different action a new key', () => {
    const { result } = renderHook(() => useCommandKeys());
    const first = result.current.keyFor('approve:a');
    expect(result.current.keyFor('approve:a,b')).not.toBe(first);
  });

  it('gives a new key to the same action once it has settled', () => {
    const { result } = renderHook(() => useCommandKeys());
    const first = result.current.keyFor('approve:a');
    result.current.settle('approve:a');
    expect(result.current.keyFor('approve:a')).not.toBe(first);
  });

  it('keeps the key when another action settles', () => {
    const { result } = renderHook(() => useCommandKeys());
    const first = result.current.keyFor('approve:a');
    result.current.settle('approve:b');
    expect(result.current.keyFor('approve:a')).toBe(first);
  });

  it('keeps the key of an action that failed while another action ran', () => {
    const { result } = renderHook(() => useCommandKeys());
    const first = result.current.keyFor('approve:a');
    result.current.keyFor('approve:b');
    expect(result.current.keyFor('approve:a')).toBe(first);
  });
});
