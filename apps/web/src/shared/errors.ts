import { t, type MessageKey } from '@app/i18n';
import { failureCode } from './result';

export function errorMessage(cause: unknown): string {
  const key = `errors.${failureCode(cause) ?? 'INTERNAL_ERROR'}` as MessageKey;
  const text = t(key);
  return text === key ? t('errors.INTERNAL_ERROR') : text;
}
