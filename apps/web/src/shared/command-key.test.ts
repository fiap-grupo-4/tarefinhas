// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { isUnknownOutcome, useCommandKeys } from './command-key';
import { AppFailure } from './result';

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

describe('isUnknownOutcome', () => {
  it('is true for failures that may have applied the command, and false for a definitive refusal', () => {
    const failure = (code: string) =>
      new AppFailure({ code, message: 'x' } as ConstructorParameters<typeof AppFailure>[0]);
    expect(isUnknownOutcome(failure('NETWORK_ERROR'))).toBe(true);
    expect(isUnknownOutcome(failure('REMOTE_ERROR'))).toBe(true);
    expect(isUnknownOutcome(failure('IDEMPOTENCY_CONFLICT'))).toBe(true);
    expect(isUnknownOutcome(failure('INVALID_TRANSITION'))).toBe(false);
    expect(isUnknownOutcome(new Error('boom'))).toBe(false);
  });
});
