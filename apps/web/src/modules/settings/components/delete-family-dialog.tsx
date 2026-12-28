'use client';

import { t } from '@app/i18n';
import { Banner, Dialog, TextField } from '@app/ui-web';
import { failureCode, errorMessage, sharedStyles } from '@/shared';
import { useState } from 'react';
import { useDeleteFamily } from '../view-models/use-account';

const pinPattern = /^\d{4}$/;

/** Irreversible: needs the PIN and the typed word before the family is deleted. */
export function DeleteFamilyDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [pin, setPin] = useState('');
  const [word, setWord] = useState('');
  const [pinMessage, setPinMessage] = useState<string>();
  const remove = useDeleteFamily();
  const confirmed = word.trim() === t('parents.settings.deleteWord');
  const rejectedPin = failureCode(remove.error) === 'INVALID_PIN';
  const pinError = pinMessage ?? (rejectedPin ? t('parents.settings.deleteWrongPin') : undefined);

  function submit() {
    if (!pinPattern.test(pin)) {
      setPinMessage(t('parents.settings.deletePinMissing'));
      return;
    }
    setPinMessage(undefined);
    remove.mutate({ pin });
  }

  return (
    <Dialog
      open={open}
      title={t('parents.settings.deleteFamily')}
      description={t('parents.settings.deleteWarning')}
      onClose={onClose}
      closeLabel={t('common.actions.close')}
      secondaryAction={{
        label: t('common.actions.cancel'),
        variant: 'secondary',
        onPress: onClose,
      }}
      primaryAction={{
        label: t('parents.settings.deleteAction'),
        disabled: !confirmed || remove.isPending,
        onPress: submit,
      }}
    >
      <div className={sharedStyles.stack}>
        <TextField
          label={t('parents.settings.deletePin')}
          value={pin}
          keyboardType="numeric"
          autoComplete="off"
          onChangeText={setPin}
          {...(pinError ? { error: pinError } : {})}
        />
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
