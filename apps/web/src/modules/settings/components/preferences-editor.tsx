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
  sampleChildName,
}: {
  profile: ProfileRef;
  name: string;
  area: Area;
  saved: Preferences;
  sampleChildName: string | undefined;
}) {
  // Only what the guardian changed is kept: a save from another device reaches the form and stays.
  const [changes, setChanges] = useState<Partial<Preferences>>({});
  const fields = useRef<HTMLDivElement>(null);
  const draft: Preferences = { ...saved, ...changes };
  const dirty = Object.keys(changedFields(changes, saved)).length > 0;
  const quietError = quietHoursError(draft.quietHours);
  /** Disabled buttons lose the focus, so the focus goes to the first field when the saved state or a discard takes the button away. */
  function focusFirstField() {
    fields.current
      ?.querySelector<HTMLElement>('input, select, textarea, [role="radio"], [role="switch"]')
      ?.focus();
  }
  const save = useSavePreferences(
    profile,
    (sent) => {
      setChanges((current) => changedFields(current, sent));
      focusFirstField();
    },
    // A failed save keeps the edits, and drops the ones that already match what is saved.
    () => setChanges((current) => changedFields(current, saved)),
  );
  useUnsavedChanges(dirty);

  // Only differences from the saved values are kept, so a reverted edit does not hide a later remote save.
  // While a save runs, edits are kept as typed: the answer decides what was sent and what is still open.
  function change(patch: Partial<Preferences>) {
    setChanges((current) => {
      const next = { ...current, ...patch };
      return save.isPending ? next : changedFields(next, saved);
    });
  }

  function submit() {
    if (save.isPending) return;
    if (quietError) {
      fields.current?.querySelector<HTMLInputElement>('input[aria-invalid="true"]')?.focus();
      return;
    }
    save.mutate(draft);
  }

  return (
    <div className={styles.editor}>
      <div className={styles.preview}>
        <PreferencesPreview
          name={name}
          area={area}
          preferences={draft}
          sampleChildName={sampleChildName}
        />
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
              busy={save.isPending}
              disabled={!dirty}
            />
            <Button
              variant="secondary"
              label={t('parents.settings.discard')}
              disabled={!dirty}
              onPress={() => {
                setChanges({});
                focusFirstField();
              }}
            />
          </div>
        </Form>
      </div>
    </div>
  );
}
