/**
 * Runs the focus move only while nobody else has the focus: the person who went on to another control
 * during a slow answer keeps it. The body is not a choice, so the move is allowed there.
 */
export function focusIfNotTaken(origin: Element | null, move: () => boolean) {
  const active = document.activeElement;
  // A control of the same card leaves with the card, so it is the same action, not somebody else's.
  const action = origin?.closest('li') ?? origin;
  if (active && active !== document.body && !action?.contains(active)) return false;
  return move();
}

/**
 * Puts the focus on the heading of the screen, if one is showing. Route changes keep the scroll the browser
 * restored, so the heading does not scroll unless the person is still on the control they used.
 */
export function focusHeading({ scroll = false }: { scroll?: boolean } = {}) {
  const heading = [...document.querySelectorAll('h1')].find(
    (candidate) => !candidate.closest('[hidden], [inert]'),
  );
  if (!heading) return false;
  heading.tabIndex = -1;
  // The browser and the router own the scroll: moving to the heading would undo a restored position.
  heading.focus(scroll ? undefined : { preventScroll: true });
  return true;
}

/** The focus is lost when nothing holds it: it fell back to the body, typically after a removal. */
export function isFocusLost(): boolean {
  const active = document.activeElement;
  return !active || active === document.body;
}
