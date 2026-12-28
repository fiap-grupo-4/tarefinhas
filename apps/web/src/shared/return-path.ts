/**
 * The page to come back to after signing in. Only a path of this application is accepted, so a
 * crafted link cannot send the guardian to another site.
 */
export function safeReturnPath(value: string | null | undefined): string | undefined {
  if (!value?.startsWith('/')) return undefined;
  // Browsers read a backslash as a slash and drop control characters: both can form "//host".
  if (value.startsWith('//') || /[\\\u0000-\u001f]/.test(value)) return undefined;
  return value;
}
