'use client';

import { useEffect, useState } from 'react';

const REFRESH_MS = 60_000;

/**
 * The current time, refreshed every minute: the day and the week move on while the screen is open,
 * including past midnight. A minute is coarse enough for a parent's screen.
 */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), REFRESH_MS);
    return () => clearInterval(timer);
  }, []);
  return now;
}
