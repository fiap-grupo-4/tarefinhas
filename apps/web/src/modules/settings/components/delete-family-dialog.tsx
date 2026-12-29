'use client';

import { t } from '@app/i18n';
import { Banner, Dialog, TextField } from '@app/ui-web';
import { useEffect, useRef, useState } from 'react';
import { errorMessage, failureCode, sharedStyles } from '@/shared';
import { useDeleteFamily } from '../view-models/use-account';

const pinPattern = /^\d{4}$/;

/**
 * Mounted only while open: closing unmounts it, so the PIN and the word never survive a cancel.
 * Irreversible: needs the PIN and the typed word before the family is deleted.
 */
export function DeleteFamilyPrompt({ onClose }: { onClose: () => void }) {
  const [pin, setPin] = useState('');
  const [word, setWord] = useState('');
  const [pinMessage, setPinMessage] = useState<string>();
  const pinField = useRef<HTMLDivElement>(null);
  const remove = useDeleteFamily();
  const confirmed = word.trim() === t('parents.settings.deleteWord');
  const rejectedPin = failureCode(remove.error) === 'INVALID_PIN';
  const pinError = pinMessage ?? (rejectedPin ? t('parents.settings.deleteWrongPin') : undefined);

  useEffect(() => {
    if (pinError) pinField.current?.querySelector('input')?.focus();
  }, [pinError]);

  // Once the deletion is sent, the answer decides: leaving now would hide a deletion that goes through.
  function close() {
    if (!remove.isPending) onClose();
  }

  function submit() {
    if (remove.isPending) return;
    if (!pinPattern.test(pin)) {
      setPinMessage(t('parents.settings.deletePinMissing'));
      return;
    }
    setPinMessage(undefined);
    remove.mutateAsync({ pin }).catch(() => undefined);
  }

  return (
    <Dialog
      open
      title={t('parents.settings.deleteFamily')}
      description={t('parents.settings.deleteWarning')}
      onClose={close}
      closeLabel={t('common.actions.close')}
      secondaryAction={{
        label: t('common.actions.cancel'),
        variant: 'secondary',
        disabled: remove.isPending,
        onPress: close,
      }}
      primaryAction={{
        label: t('parents.settings.deleteAction'),
        disabled: !confirmed,
        busy: remove.isPending,
        onPress: submit,
      }}
    >
      <div className={sharedStyles.stack}>
        <p className={sharedStyles.muted}>{t('parents.settings.deleteKeepsLogins')}</p>
        {remove.isPending ? (
          <p role="status" className={sharedStyles.muted}>
            {t('parents.settings.deleteRunning')}
          </p>
        ) : null}
        <div ref={pinField}>
          <TextField
            label={t('parents.settings.deletePin')}
            value={pin}
            keyboardType="numeric"
            secureTextEntry
            autoComplete="off"
            onChangeText={setPin}
            {...(pinError ? { error: pinError } : {})}
          />
        </div>
        <TextField
          label={t('parents.settings.deleteConfirmLabel')}
          value={word}
          autoComplete="off"
          onChangeText={setWord}
        />
        {remove.error && !rejectedPin ? (
          <Banner tone="danger" message={errorMessage(remove.error)} />
        ) : null}
      </div>
    </Dialog>
  );
}
