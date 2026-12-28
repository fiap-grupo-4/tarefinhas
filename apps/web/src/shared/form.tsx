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
  const [refusals, setRefusals] = useState(0);

  useEffect(() => {
    if (refusals > 0) form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [refusals]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (running.current) return;
    running.current = true;
    const submitted = onSubmit();
    setRefusals((count) => count + 1);
    try {
      await submitted;
    } catch {
      // The screen shows the failure from the state of its mutation.
    } finally {
      running.current = false;
      setRefusals((count) => count + 1);
    }
  }

  return (
    <form ref={form} className={styles.form} noValidate onSubmit={handleSubmit}>
      {children}
    </form>
  );
}
