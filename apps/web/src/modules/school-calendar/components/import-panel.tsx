'use client';

import type { Child } from '@app/domain';
import { t } from '@app/i18n';
import { Banner, Button, Heading, Surface } from '@app/ui-web';
import { useEffect, useId, useRef } from 'react';
import { sharedStyles, useSimpleMode } from '@/shared';
import { useIcsFile } from '../view-models/use-ics-file';
import styles from './agenda.module.css';
import { ImportPreview } from './import-preview';

const errorMessages = {
  NOT_CALENDAR: 'parents.agenda.importError',
  NO_EVENTS: 'parents.agenda.noEvents',
  TOO_LARGE: 'parents.agenda.tooLarge',
} as const;

export function ImportPanel({
  childList,
  onImported,
  onCancel,
  onNewEvent,
}: {
  childList: Child[];
  onImported: (message: string, firstDay: string) => void;
  onCancel: () => void;
  onNewEvent: () => void;
}) {
  const simple = useSimpleMode();
  const { file, read, clear } = useIcsFile();
  const inputId = useId();
  const input = useRef<HTMLInputElement>(null);
  const title = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (file) title.current?.focus();
    else input.current?.focus();
  }, [file]);

  const heading = !file
    ? t('parents.agenda.import')
    : file.ok
      ? t('parents.agenda.reviewFile', { file: file.name })
      : t('parents.agenda.importErrorTitle');

  return (
    <Surface padding={5}>
      <div className={sharedStyles.stack}>
        <div ref={title} tabIndex={-1}>
          <Heading level={2}>{heading}</Heading>
        </div>
        {!file ? (
          <>
            <div className={styles.field}>
              <label htmlFor={inputId}>{t('parents.agenda.fileLabel')}</label>
              <input
                ref={input}
                id={inputId}
                className={styles.input}
                type="file"
                accept=".ics,text/calendar"
                aria-describedby={`${inputId}-hint`}
                onChange={(event) => {
                  const chosen = event.target.files?.[0];
                  if (chosen) void read(chosen);
                }}
              />
              <p id={`${inputId}-hint`} className={sharedStyles.muted}>
                {t('parents.agenda.fileHint')}
              </p>
            </div>
            <div>
              <Button variant="secondary" label={t('common.actions.cancel')} onPress={onCancel} />
            </div>
          </>
        ) : file.ok ? (
          <ImportPreview
            calendar={file}
            childList={childList}
            onImported={onImported}
            onCancel={onCancel}
          />
        ) : (
          <>
            <Banner tone="danger" message={t(errorMessages[file.reason], { file: file.name })} />
            <p className={sharedStyles.text}>{t('parents.agenda.importErrorWhat')}</p>
            <ul>
              <li>{t('parents.agenda.importErrorHint1')}</li>
              <li>{t('parents.agenda.importErrorHint2')}</li>
            </ul>
            <div className={sharedStyles.actions}>
              <Button label={t('parents.agenda.chooseFile')} onPress={clear} />
              {simple ? null : (
                <Button variant="secondary" label={t('parents.agenda.new')} onPress={onNewEvent} />
              )}
              <Button variant="secondary" label={t('common.actions.cancel')} onPress={onCancel} />
            </div>
          </>
        )}
      </div>
    </Surface>
  );
}
