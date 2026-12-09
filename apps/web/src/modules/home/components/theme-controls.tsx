'use client';

import { useTheme } from '@/composition/theme-provider';
import { t } from '@app/i18n';
import type { FontFamily, FontLevel } from '@app/tokens';
import styles from './theme-controls.module.css';

export function ThemeControls() {
  const { preferences, theme, updatePreferences } = useTheme();
  return (
    <section className={styles.controls} aria-labelledby="theme-controls-title">
      <h2 id="theme-controls-title">{t('a11y.theme.label')}</h2>
      <div className={styles.group}>
        <span>{t('a11y.theme.colorScheme')}</span>
        <div className={styles.buttons}>
          <button
            type="button"
            aria-pressed={theme.mode === 'light'}
            onClick={() => updatePreferences({ theme: 'light' })}
          >
            {t('a11y.theme.light')}
          </button>
          <button
            type="button"
            aria-pressed={theme.mode === 'dark'}
            onClick={() => updatePreferences({ theme: 'dark' })}
          >
            {t('a11y.theme.dark')}
          </button>
        </div>
      </div>
      <label>
        <span>{t('a11y.theme.fontFamily')}</span>
        <select
          value={theme.fontFamily}
          onChange={(event) => updatePreferences({ fontFamily: event.target.value as FontFamily })}
        >
          <option value="default">{t('a11y.theme.fontDefault')}</option>
          <option value="readable">{t('a11y.theme.fontReadable')}</option>
          <option value="dyslexia">{t('a11y.theme.fontDyslexia')}</option>
        </select>
      </label>
      <label>
        <span>{t('a11y.theme.fontLevel')}</span>
        <select
          value={theme.fontLevel}
          onChange={(event) =>
            updatePreferences({ fontLevel: Number(event.target.value) as FontLevel })
          }
        >
          <option value={1}>100%</option>
          <option value={2}>115%</option>
          <option value={3}>130%</option>
          <option value={4}>150%</option>
        </select>
      </label>
      <label className={styles.checkbox}>
        <input
          type="checkbox"
          checked={theme.contrast === 'high'}
          onChange={(event) =>
            updatePreferences({ contrast: event.target.checked ? 'high' : 'standard' })
          }
        />
        <span>{t('a11y.theme.high')}</span>
      </label>
      <label className={styles.checkbox}>
        <input
          type="checkbox"
          checked={preferences.reducedMotion ?? false}
          onChange={(event) => updatePreferences({ reducedMotion: event.target.checked })}
        />
        <span>{t('a11y.theme.reducedMotion')}</span>
      </label>
    </section>
  );
}
