'use client';

import { useEffect, useRef, type RefObject } from 'react';

/**
 * A press can take away the control that holds the focus: a button that turns disabled, or one that
 * leaves the screen. The focus then falls to the body. Call the returned `markPress` in the press
 * handler; when `trigger` changes and the focus was lost, it moves to the first enabled button of the
 * container. A focus that is still on a working control, or elsewhere, is left alone.
 */
export function useRecoverFocus(container: RefObject<HTMLElement | null>, trigger: unknown) {
  const pressed = useRef(false);
  useEffect(() => {
    if (!pressed.current) return;
    pressed.current = false;
    const active = document.activeElement;
    const lost = !active || active === document.body || (active as HTMLButtonElement).disabled;
    if (lost) container.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus();
  }, [container, trigger]);
  return () => {
    pressed.current = true;
  };
}
