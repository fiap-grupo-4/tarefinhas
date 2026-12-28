'use client';

import { useEffect, useState } from 'react';

export function useRemainingSeconds(expiresAt: string): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  return Math.max(0, Math.ceil((Date.parse(expiresAt) - now) / 1000));
}
