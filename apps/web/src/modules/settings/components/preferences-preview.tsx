'use client';

import { useTheme } from '@/composition/theme-provider';
import type { Preferences } from '@app/domain';
import { t } from '@app/i18n';
import { fontLevelScales, resolveTheme, type Area } from '@app/tokens';
import { Button, Heading, Surface } from '@app/ui-web';
import { sharedStyles } from '@/shared';
import styles from './preferences-preview.module.css';

const SAMPLE_WAITING_COUNT = 3;

/**
 * Draws the draft in its own box. Tokens are rem based on the root, so the draft's font level is
 * applied as a zoom relative to the app's own level: the preview is the same size at any app level.
 */
export function PreferencesPreview({
  name,
  area,
  preferences,
  sampleChildName,
}: {
  name: string;
  area: Area;
  preferences: Preferences;
  /** A real child of the family for the guardian's sample; undefined when there is none yet. */
  sampleChildName: string | undefined;
}) {
  const appLevel = useTheme().theme.typography.levelScale;
  const { attributes } = resolveTheme(preferences, {}, area);
  const { 'data-font-level': _ownLevel, ...look } = attributes;
  const zoom = fontLevelScales[preferences.fontLevel] / appLevel;
  const isChild = area === 'child';

  return (
    <section
      aria-label={t('parents.settings.previewLabel')}
      data-testid="settings-preview"
      className={styles.preview}
      inert
      style={{ zoom }}
      {...look}
    >
      <Surface padding={5}>
        <div className={sharedStyles.stack}>
          <Heading level={2}>
            {isChild
              ? t('parents.settings.previewTitle', { name })
              : t('parents.settings.previewGuardianTitle')}
          </Heading>
          {isChild ? (
            <>
              <p>{t('parents.settings.previewSample', { name })}</p>
              <Surface tone="mint" padding={4}>
                <div className={sharedStyles.stack}>
                  <p>{t('parents.settings.previewTask')}</p>
                  <p className={sharedStyles.muted}>
                    {preferences.hideClock
                      ? t('parents.settings.previewTaskMetaNoClock')
                      : t('parents.settings.previewTaskMeta')}
                  </p>
                  <div>
                    <Button label={t('parents.settings.previewAction')} onPress={() => {}} />
                  </div>
                </div>
              </Surface>
            </>
          ) : (
            <div className={sharedStyles.stack}>
              <Surface tone="vanilla" padding={4}>
                <p className={sharedStyles.muted}>{t('parents.settings.previewWaitingLabel')}</p>
                <p className={styles.count}>{SAMPLE_WAITING_COUNT}</p>
              </Surface>
              <Surface tone="card" padding={4}>
                <p>{sampleChildName ?? t('parents.settings.previewSampleChildNone')}</p>
                <p className={sharedStyles.muted}>{t('parents.settings.previewWaitingRow')}</p>
              </Surface>
            </div>
          )}
          <p className={sharedStyles.muted}>
            {preferences.hideClock
              ? t('parents.settings.previewClockHidden')
              : t('parents.settings.previewClockShown')}
          </p>
          <p className={sharedStyles.muted}>
            {preferences.readAloud
              ? t('parents.settings.previewReadAloudOn')
              : t('parents.settings.previewReadAloudOff')}
          </p>
          <p className={sharedStyles.muted}>{t('parents.settings.previewNote')}</p>
        </div>
      </Surface>
    </section>
  );
}
