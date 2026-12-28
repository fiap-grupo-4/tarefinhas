'use client';

import type { ProfileRef } from '@app/application';
import type { Preferences } from '@app/domain';
import { t } from '@app/i18n';
import { Banner, Button } from '@app/ui-web';
import type { Area } from '@app/tokens';
import { errorMessage, Form, sharedStyles, useUnsavedChanges } from '@/shared';
import { useRef, useState } from 'react';
import styles from './preferences-editor.module.css';
import { changedFields, quietHoursError } from '../view-models/draft';
import { useSavePreferences } from '../view-models/use-preferences';
import { PreferenceFields } from './preference-fields';
import { PreferencesPreview } from './preferences-preview';

/** Holds the draft of one profile. Keyed by profile, so switching profiles starts from its saved values. */
export function PreferencesEditor({
  profile,
  name,
  area,
  saved,
}: {
  profile: ProfileRef;
  name: string;
  area: Area;
  saved: Preferences;
}) {
  // Only what the guardian changed is kept: a save from another device reaches the form and stays.
  const [changes, setChanges] = useState<Partial<Preferences>>({});
  const fields = useRef<HTMLDivElement>(null);
  const draft: Preferences = { ...saved, ...changes };
  const dirty = Object.keys(changedFields(changes, saved)).length > 0;
  const quietError = quietHoursError(draft.quietHours);
  const save = useSavePreferences(profile, (sent) =>
    setChanges((current) => changedFields(current, sent)),
  );
  useUnsavedChanges(dirty);

  // Only differences from the saved values are kept, so a reverted edit does not hide a later remote save.
  function change(patch: Partial<Preferences>) {
    setChanges((current) => changedFields({ ...current, ...patch }, saved));
  }

  function submit() {
    if (quietError) {
      fields.current?.querySelector<HTMLInputElement>('input[aria-invalid="true"]')?.focus();
      return;
    }
    save.mutate(draft);
  }

  return (
    <div className={styles.editor}>
      <div className={styles.preview}>
        <PreferencesPreview name={name} area={area} preferences={draft} />
      </div>
      <div className={styles.form}>
        <Form onSubmit={submit}>
          <div ref={fields}>
            <PreferenceFields
              draft={draft}
              quietError={quietError}
              isChild={area === 'child'}
              onChange={change}
            />
          </div>
          {save.error ? <Banner tone="danger" message={errorMessage(save.error)} /> : null}
          <div className={sharedStyles.actions}>
            <Button
              submit
              label={t('parents.settings.save')}
              loading={save.isPending}
              disabled={!dirty}
            />
            <Button
              variant="secondary"
              label={t('parents.settings.discard')}
              disabled={!dirty}
              onPress={() => setChanges({})}
            />
          </div>
        </Form>
      </div>
    </div>
  );
}
