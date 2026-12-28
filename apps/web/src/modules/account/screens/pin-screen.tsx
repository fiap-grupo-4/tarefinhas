'use client';

import { validateGuardianPin } from '@app/domain';
import { t } from '@app/i18n';
import { Banner, Button } from '@app/ui-web';
import { useState } from 'react';
import {
  errorMessage,
  Failure,
  Form,
  Loading,
  sharedStyles,
  StandalonePage,
  useAppMutation,
  useRefreshSession,
  useSimpleMode,
  useUseCases,
} from '@/shared';
import { PinInput } from '../components/pin-input';
import { stepPaths, useRedirect, useSignUpStep } from '../view-models/use-sign-up-step';

/** First PIN only: once there is one, this step is behind the guardian. */
export function PinScreen() {
  const useCases = useUseCases();
  const refreshSession = useRefreshSession();
  const simple = useSimpleMode();
  const { step, failure, retry } = useSignUpStep();
  const [pin, setPin] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [errors, setErrors] = useState<{ pin?: string; confirmation?: string }>({});
  const save = useAppMutation(
    (value: string) => useCases.account.setGuardianPin.execute({ pin: value }),
    { onSuccess: refreshSession },
  );
  useRedirect(step && step !== 'pin' ? stepPaths[step] : undefined);

  function submit() {
    if (!validateGuardianPin(pin).success) {
      return setErrors({ pin: t('parents.pin.fourDigits') });
    }
    if (pin !== confirmation) {
      setConfirmation('');
      return setErrors({ confirmation: t('parents.auth.pinMismatch') });
    }
    setErrors({});
    return save.mutateAsync(pin);
  }

  function content() {
    if (failure) return <Failure cause={failure} onRetry={retry} />;
    if (step !== 'pin') return <Loading />;
    return (
      <>
        <p className={sharedStyles.text}>{t('parents.auth.pinDesc')}</p>
        {simple ? (
          <p className={sharedStyles.muted}>{t('parents.auth.stepOf', { current: 2, total: 4 })}</p>
        ) : (
          <p className={sharedStyles.muted}>{t('parents.auth.pinHint')}</p>
        )}
        <Form onSubmit={submit}>
          <PinInput
            label={t('parents.pin.label')}
            value={pin}
            onChangeText={setPin}
            error={errors.pin}
          />
          <PinInput
            label={t('parents.pin.confirmLabel')}
            value={confirmation}
            onChangeText={setConfirmation}
            error={errors.confirmation}
          />
          {save.error ? <Banner tone="danger" message={errorMessage(save.error)} /> : null}
          <Button submit label={t('parents.auth.pinNext')} loading={save.isPending} />
        </Form>
      </>
    );
  }

  return <StandalonePage title={t('parents.auth.pinTitle')}>{content()}</StandalonePage>;
}
