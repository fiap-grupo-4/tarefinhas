import { describe, expect, it } from 'vitest';
import { createTranslator, t } from './index';

describe('i18n', () => {
  it('resolves centralized Portuguese texts', () => {
    expect(t('common.app.name')).toBe('Tarefinhas');
    expect(t('a11y.theme.dark')).toBe('Escuro');
  });

  it('interpolates named parameters', () => {
    expect(t('home.welcome', { name: 'Lia' })).toBe('Olá, Lia!');
  });

  it('supports creating a translator and returns unknown keys for diagnosis', () => {
    const translate = createTranslator('pt-BR');
    expect(translate('errors.INTERNAL_ERROR')).toContain('Tente novamente');
    expect(translate('missing.key' as never)).toBe('missing.key');
  });
});
