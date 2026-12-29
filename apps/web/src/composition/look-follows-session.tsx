'use client';

import { useEffect, useRef } from 'react';
import { useSession } from '@/shared';
import { useTheme } from './theme-provider';

/** When an account leaves the device, its look leaves with it: the next person gets the defaults. */
export function LookFollowsSession() {
  const status = useSession().data?.status;
  const { replacePreferences } = useTheme();
  const wasSignedIn = useRef(false);

  useEffect(() => {
    if (status === undefined) return;
    if (status !== 'SIGNED_OUT') {
      wasSignedIn.current = true;
      return;
    }
    // A visitor who was never signed in keeps the look they chose on the public pages.
    if (wasSignedIn.current) replacePreferences({});
    wasSignedIn.current = false;
  }, [status, replacePreferences]);

  return null;
}
