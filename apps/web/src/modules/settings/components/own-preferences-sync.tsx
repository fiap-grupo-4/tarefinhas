'use client';

import { useEffect, useRef } from 'react';
import { useTheme } from '@/composition/theme-provider';
import { guardianProfile } from '../view-models/profiles';
import { usePreferences } from '../view-models/use-preferences';
import { visualPreferences } from '../view-models/visual-preferences';

/** Paints the signed-in guardian's saved look on the app, on any device and after every reload. */
export function OwnPreferencesSync({ guardianId }: { guardianId: string }) {
  const saved = usePreferences(guardianProfile(guardianId)).data;
  const { replacePreferences } = useTheme();
  const applied = useRef<unknown>(undefined);

  useEffect(() => {
    if (!saved || applied.current === saved) return;
    applied.current = saved;
    replacePreferences(visualPreferences(saved));
  }, [saved, replacePreferences]);

  return null;
}
