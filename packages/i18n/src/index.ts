import a11y from './locales/pt-BR/a11y.json';
import child from './locales/pt-BR/child.json';
import common from './locales/pt-BR/common.json';
import errors from './locales/pt-BR/errors.json';
import home from './locales/pt-BR/home.json';
import notifications from './locales/pt-BR/notifications.json';
import parents from './locales/pt-BR/parents.json';

export const locales = ['pt-BR'] as const;
export type Locale = (typeof locales)[number];
export type MessageParams = Record<string, string | number>;

const messages = {
  'pt-BR': { a11y, child, common, errors, home, notifications, parents },
} as const;

type MessagePath<T> = {
  [K in keyof T & string]: T[K] extends string ? K : `${K}.${MessagePath<T[K]>}`;
}[keyof T & string];

export type MessageKey = MessagePath<(typeof messages)['pt-BR']>;

export function translate(
  key: MessageKey,
  params: MessageParams = {},
  locale: Locale = 'pt-BR',
): string {
  const value = key.split('.').reduce<unknown>((current, part) => {
    return typeof current === 'object' && current !== null
      ? (current as Record<string, unknown>)[part]
      : undefined;
  }, messages[locale]);
  if (typeof value !== 'string') return key;
  return value.replace(/\{\{(?<name>\w+)\}\}/g, (match, name: string) => {
    return params[name]?.toString() ?? match;
  });
}

export function createTranslator(locale: Locale = 'pt-BR') {
  return (key: MessageKey, params?: MessageParams) => translate(key, params, locale);
}

export const t = createTranslator();
