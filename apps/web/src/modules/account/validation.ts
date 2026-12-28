import { t } from '@app/i18n';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MIN_PASSWORD_LENGTH = 8;

export function nameError(name: string) {
  return name.trim() ? undefined : t('parents.auth.nameMissing');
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
