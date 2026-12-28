'use client';

import { createContext, useContext } from 'react';

/** Filled by the theme provider, so that the screens need not know where the theme lives. */
export const SimpleModeContext = createContext(false);

/** Simple mode shows one main action per screen and leaves the explanations out. */
export const useSimpleMode = () => useContext(SimpleModeContext);
