import { messages } from './locales';

export const locales = ['pt-BR'] as const;
export type Locale = (typeof locales)[number];
export type MessageParams = Record<string, string | number>;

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
