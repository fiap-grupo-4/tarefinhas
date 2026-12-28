'use client';

import { useEffect, useState } from 'react';

export function useRemainingSeconds(expiresAt: string): number {
  const remaining = () => Math.max(0, Math.ceil((Date.parse(expiresAt) - Date.now()) / 1000));
  const [seconds, setSeconds] = useState(remaining);

  useEffect(() => {
    const interval = setInterval(() => setSeconds(remaining()), 1000);
    return () => clearInterval(interval);
  });

  return seconds;
}
