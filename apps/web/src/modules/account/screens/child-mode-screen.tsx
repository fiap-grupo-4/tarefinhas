'use client';

import { validateGuardianPin } from '@app/domain';
import { t } from '@app/i18n';
import { Button } from '@app/ui-web';
import { useState } from 'react';
import {
  errorMessage,
  Form,
  sharedStyles,
  StandalonePage,
  useAppMutation,
  useRefreshSession,
  useUseCases,
} from '@/shared';
import { PinInput } from '../components/pin-input';

export function ChildModeScreen() {
  const useCases = useUseCases();
  const refreshSession = useRefreshSession();
  const [pin, setPin] = useState('');
  const [invalid, setInvalid] = useState<string>();
  const leave = useAppMutation(
    (value: string) => useCases.account.exitChildMode.execute({ pin: value }),
    { onSuccess: refreshSession },
  );
  const error = invalid ?? (leave.error ? errorMessage(leave.error) : undefined);

  function submit() {
    if (!validateGuardianPin(pin).success) return setInvalid(t('parents.pin.fourDigits'));
    setInvalid(undefined);
    return leave.mutateAsync(pin);
  }

  return (
    <StandalonePage title={t('parents.childMode.title')}>
      <p className={sharedStyles.text}>{t('parents.childMode.description')}</p>
      <Form onSubmit={submit}>
        <PinInput
          label={t('parents.childMode.pinLabel')}
          value={pin}
          onChangeText={setPin}
          error={error}
        />
        <Button submit label={t('parents.childMode.leave')} loading={leave.isPending} />
      </Form>
    </StandalonePage>
  );
}

export function ChildDeviceScreen() {
  return (
    <StandalonePage title={t('parents.childDevice.title')}>
      <p className={sharedStyles.text}>{t('parents.childDevice.description')}</p>
    </StandalonePage>
  );
}
