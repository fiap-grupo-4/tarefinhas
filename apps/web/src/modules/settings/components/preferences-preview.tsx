'use client';

import type { Preferences } from '@app/domain';
import { t } from '@app/i18n';
import { Button, Heading, Surface } from '@app/ui-web';
import { resolveTheme, type Area } from '@app/tokens';
import { sharedStyles } from '@/shared';

/** Paints the draft inside its own box, so the rest of the app keeps the saved look. */
export function PreferencesPreview({
  name,
  area,
  preferences,
}: {
  name: string;
  area: Area;
  preferences: Preferences;
}) {
  const { attributes } = resolveTheme(preferences, {}, area);
  return (
    <section
      aria-label={t('parents.settings.previewTitle', { name })}
      data-testid="settings-preview"
      inert
      {...attributes}
    >
      <Surface padding={5}>
        <div className={sharedStyles.stack}>
          <Heading level={2}>{t('parents.settings.previewTitle', { name })}</Heading>
          <p>{t('parents.settings.previewSample', { name })}</p>
          <div>
            <Button label={t('parents.settings.previewAction')} onPress={() => {}} />
          </div>
          <p className={sharedStyles.muted}>{t('parents.settings.previewNote')}</p>
        </div>
      </Surface>
    </section>
  );
}
