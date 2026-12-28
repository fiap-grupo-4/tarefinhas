'use client';

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import styles from './shared.module.css';

/**
 * A form that ignores a second submit while the first is running and moves the focus to the first
 * invalid field, whether the screen or the server refused it.
 */
export function Form({ onSubmit, children }: { onSubmit: () => unknown; children: ReactNode }) {
  const form = useRef<HTMLFormElement>(null);
  const running = useRef(false);
  const awaitingFocus = useRef(false);
  const [, setAttempts] = useState(0);

  // Every render: a refusal from the server may be shown well after the submit has settled.
  useEffect(() => {
    if (!awaitingFocus.current) return;
    const invalid = form.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
    if (!invalid) return;
    awaitingFocus.current = false;
    invalid.focus();
  });

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (running.current) return;
    running.current = true;
    awaitingFocus.current = true;
    const submitted = onSubmit();
    // Renders even when the screen repeats the same message, which alone would render nothing.
    setAttempts((count) => count + 1);
    try {
      await submitted;
    } catch {
      // The screen shows the failure from the state of its mutation.
    } finally {
      running.current = false;
      setAttempts((count) => count + 1);
    }
  }

  return (
    <form
      ref={form}
      className={styles.form}
      noValidate
      onSubmit={handleSubmit}
      // Back to typing: a later message must not pull the focus away.
      onInput={() => (awaitingFocus.current = false)}
    >
      {children}
    </form>
  );
}
