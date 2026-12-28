'use client';

import { useRef } from 'react';

interface Attempt {
  action: string;
  key: string;
}

/**
 * The idempotency keys of the sensitive commands on one screen. A retry of the same action sends
 * the key of its first attempt, so the API can recognise it; a new action gets a new key.
 */
export function useCommandKeys() {
  const attempt = useRef<Attempt | undefined>(undefined);
  return {
    keyFor(action: string): string {
      if (attempt.current?.action !== action) {
        attempt.current = { action, key: crypto.randomUUID() };
      }
      return attempt.current.key;
    },
    /** Call after the action succeeded: its next run is a new action. */
    settle(action: string) {
      if (attempt.current?.action === action) attempt.current = undefined;
    },
  };
}
