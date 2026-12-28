'use client';

import { useRef, useState } from 'react';
import { focusHeading, focusIfNotTaken } from '@/shared';

/**
 * One command per item: a press while the item's own command runs sends nothing, the item shows busy
 * only while that command runs, and its failure stays until the item is sent again. Another item's
 * success does not clear it.
 */
export function useItemCommand() {
  // Read before the redraw, so two presses in the same tick send one command.
  const sending = useRef(new Set<string>());
  const [running, setRunning] = useState<ReadonlySet<string>>(() => new Set());
  const [failures, setFailures] = useState<ReadonlyMap<string, string>>(() => new Map());

  function run(itemId: string, command: () => Promise<unknown>, failureMessage: string) {
    if (sending.current.has(itemId)) return;
    sending.current.add(itemId);
    setRunning((current) => withItem(current, itemId));
    setFailures((current) => withoutKey(current, itemId));
    const origin = document.activeElement;
    command()
      .then(() => focusIfNotTaken(origin, () => focusHeading({ scroll: true })))
      .catch(() => setFailures((current) => new Map(current).set(itemId, failureMessage)))
      .finally(() => {
        sending.current.delete(itemId);
        setRunning((current) => withoutItem(current, itemId));
      });
  }

  return { running, failures, run };
}

function withItem(items: ReadonlySet<string>, itemId: string) {
  return new Set(items).add(itemId);
}

function withoutItem(items: ReadonlySet<string>, itemId: string) {
  const next = new Set(items);
  next.delete(itemId);
  return next;
}

function withoutKey(failures: ReadonlyMap<string, string>, itemId: string) {
  const next = new Map(failures);
  next.delete(itemId);
  return next;
}
