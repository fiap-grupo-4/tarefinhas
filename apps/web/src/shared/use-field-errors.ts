'use client';

import { useState } from 'react';

/** The messages of a form, each one leaving as soon as its field is being corrected. */
export function useFieldErrors<Field extends string>() {
  const [errors, setErrors] = useState<Partial<Record<Field, string | undefined>>>({});

  const correcting =
    <Value>(apply: (value: Value) => void, ...fields: Field[]) =>
    (value: Value) => {
      setErrors((current) => {
        const next = { ...current };
        for (const field of fields) delete next[field];
        return next;
      });
      apply(value);
    };

  return { errors, setErrors, correcting };
}
