import { businessRules } from '@app/domain';

export type ReturnDraft =
  { valid: true; message: string } | { valid: false; reason: ReturnRefusal };

export type ReturnRefusal = 'required' | 'tooLong';

/** A return needs a message of at most the domain limit; the screen shows the reason beside the field. */
export function validateReturnDraft(message: string): ReturnDraft {
  const trimmed = message.trim();
  if (trimmed.length === 0) return { valid: false, reason: 'required' };
  if (trimmed.length > businessRules.returnMessage.maxLength) {
    return { valid: false, reason: 'tooLong' };
  }
  return { valid: true, message: trimmed };
}
