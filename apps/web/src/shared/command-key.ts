'use client';

import { useRef } from 'react';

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
