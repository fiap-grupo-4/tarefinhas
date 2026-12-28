/** A return needs a message, the same rule the domain applies; the screen shows it beside the field. */
export function validateReturnDraft(
  message: string,
): { valid: true; message: string } | { valid: false } {
  const trimmed = message.trim();
  return trimmed.length > 0 ? { valid: true, message: trimmed } : { valid: false };
}
