'use client';

import { useTheme } from '@/composition/theme-provider';

/** Simple mode shows one main action per screen and leaves the explanations out. */
export const useSimpleMode = () => useTheme().theme.complexity === 'simple';
