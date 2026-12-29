'use client';

import { useRef } from 'react';
import { failureCode } from './result';

/**
 * The idempotency keys of the sensitive commands on one screen. A retry of an action sends the key
 * of its first attempt, so the API can recognise it, even when another action ran in between. A
 * settled action (succeeded, or refused for good) gets a new key the next time it runs.
 */
export function useCommandKeys() {
  const keys = useRef(new Map<string, string>());
  return {
    keyFor(action: string): string {
      const known = keys.current.get(action);
      if (known) return known;
      const key = crypto.randomUUID();
      keys.current.set(action, key);
      return key;
    },
    settle(action: string) {
      keys.current.delete(action);
    },
  };
}

const UNKNOWN_OUTCOME_CODES = new Set(['NETWORK_ERROR', 'REMOTE_ERROR', 'IDEMPOTENCY_CONFLICT']);

/**
 * When the connection was lost (NETWORK_ERROR), or the server did not answer for certain
 * (REMOTE_ERROR, IDEMPOTENCY_CONFLICT), the command may have been applied: its retry must keep the
 * key. Any other refusal ends the action, so its key can be settled.
 */
export const isUnknownOutcome = (cause: unknown) =>
  UNKNOWN_OUTCOME_CODES.has(failureCode(cause) ?? '');
