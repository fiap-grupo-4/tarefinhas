import { t } from '@app/i18n';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MIN_PASSWORD_LENGTH = 8;

/** The limit the server puts on the name of a guardian. */
const MAX_NAME_LENGTH = 60;

export function nameError(name: string) {
  const trimmed = name.trim();
  if (!trimmed) return t('parents.auth.nameMissing');
  return trimmed.length > MAX_NAME_LENGTH ? t('parents.auth.nameTooLong') : undefined;
}

export function emailError(email: string) {
  if (!email.trim()) return t('parents.auth.emailMissing');
  return emailPattern.test(email.trim()) ? undefined : t('errors.INVALID_EMAIL');
}

export function newPasswordError(password: string) {
  return password.length >= MIN_PASSWORD_LENGTH ? undefined : t('parents.auth.weakPassword');
}

export const hasErrors = (errors: Record<string, string | undefined>) =>
  Object.values(errors).some(Boolean);
