'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { focusHeading } from './focus-heading';

/** Whoever has these keeps the focus: it was put there on purpose. */
const HOLDS_FOCUS = 'input, textarea, select, [aria-invalid="true"], [autofocus]';
const OPEN_DIALOG = '[role="dialog"], [role="alertdialog"], dialog[open]';

/**
 * A client side navigation replaces the screen and leaves the focus on the body, or on the menu that
 * was used: keyboard and screen reader users go on from the heading of the new page. The query and
 * the fragment are not a new page.
 */
export function RouteFocus() {
  const path = usePathname();
  const shownPath = useRef(path);

  useEffect(() => {
    if (shownPath.current === path) return;
    shownPath.current = path;
    if (window.location.hash) return;
    const origin = document.activeElement;

    /** True once there is nothing left to do for this page. */
    function settle() {
      const active = document.activeElement;
      if (active !== document.body && active !== origin) return true;
      if (active?.matches(HOLDS_FOCUS) || document.querySelector(OPEN_DIALOG)) return true;
      return focusHeading();
    }

    if (settle()) return;
    // The page is still loading: its heading comes later.
    const later = new MutationObserver(() => {
      if (settle()) later.disconnect();
    });
    later.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['hidden'],
    });
    return () => later.disconnect();
  }, [path]);

  return null;
}
