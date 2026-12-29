'use client';

import { useState } from 'react';
import { familyTimezone } from '../dates';
import { ICS_LIMITS, parseIcs, type IcsResult } from '../ics';

type ReadFile =
  | ({ name: string } & Extract<IcsResult, { ok: true }>)
  | { name: string; ok: false; reason: Extract<IcsResult, { ok: false }>['reason'] };

/** Reads the chosen file in the browser. Nothing is sent anywhere until the guardian confirms. */
export function useIcsFile() {
  const [file, setFile] = useState<ReadFile>();

  async function read(chosen: File) {
    const name = chosen.name;
    if (chosen.size > ICS_LIMITS.bytes) return setFile({ name, ok: false, reason: 'TOO_LARGE' });
    try {
      setFile({ name, ...parseIcs(await chosen.text(), familyTimezone) });
    } catch {
      setFile({ name, ok: false, reason: 'NOT_CALENDAR' });
    }
  }

  return { file, read, clear: () => setFile(undefined) };
}
