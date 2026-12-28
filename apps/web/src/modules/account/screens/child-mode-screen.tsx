'use client';

import { validateGuardianPin } from '@app/domain';
import { t } from '@app/i18n';
import { Button } from '@app/ui-web';
import { useState } from 'react';
import {
  errorMessage,
  failureCode,
  Form,
  sharedStyles,
  StandalonePage,
  useSecretMutation,
  useRefreshSession,
  useUseCases,
} from '@/shared';
import { PinInput } from '../components/pin-input';

export function ChildModeScreen() {
  const useCases = useUseCases();
  const refreshSession = useRefreshSession();
  const [pin, setPin] = useState('');
  const [invalid, setInvalid] = useState<string>();
  const leave = useSecretMutation(
    (value: string) => useCases.account.exitChildMode.execute({ pin: value }),
    { onSuccess: refreshSession },
  );
  // The server calls a PIN that does not match "invalid", which reads as a format problem.
  const refusal =
    failureCode(leave.error) === 'INVALID_PIN'
      ? t('parents.childMode.wrongPin')
      : leave.error && errorMessage(leave.error);
  const error = invalid ?? refusal ?? undefined;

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
          onChangeText={(typed) => {
            setInvalid(undefined);
            // Resetting a check on its way would hide that it is running.
            if (leave.error) leave.reset();
            setPin(typed);
          }}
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
