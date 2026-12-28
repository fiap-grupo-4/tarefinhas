const ANY_ORIGIN = 'http://return-path.invalid';

/**
 * The page to come back to after signing in. Only a path of this application is accepted, so a
 * crafted link cannot send the guardian to another site.
 */
export function safeReturnPath(value: string | null | undefined): string | undefined {
  if (!value?.startsWith('/') || value.startsWith('//')) return undefined;
  // Browsers read a backslash as a slash and drop control characters: both can form "//host".
  if (/[\\\u0000-\u001f]/.test(value)) return undefined;
  // Decided on what the browser will read: dot segments can leave a path that starts with "//".
  const { origin, pathname, search, hash } = new URL(value, ANY_ORIGIN);
  if (origin !== ANY_ORIGIN || pathname.startsWith('//')) return undefined;
  return `${pathname}${search}${hash}`;
}
