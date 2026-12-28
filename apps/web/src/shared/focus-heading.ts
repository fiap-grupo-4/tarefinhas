/** Puts the focus on the heading of the screen, if one is showing. */
export function focusHeading() {
  const heading = [...document.querySelectorAll('h1')].find(
    (candidate) => !candidate.closest('[hidden], [inert]'),
  );
  if (!heading) return false;
  heading.tabIndex = -1;
  // The browser and the router own the scroll: moving to the heading would undo a restored position.
  heading.focus({ preventScroll: true });
  return true;
}

/** The focus is lost when nothing holds it: it fell back to the body, typically after a removal. */
export function isFocusLost(): boolean {
  const active = document.activeElement;
  return !active || active === document.body;
}
