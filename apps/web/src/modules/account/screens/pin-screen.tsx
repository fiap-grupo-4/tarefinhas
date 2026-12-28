'use client';

import { validateGuardianPin } from '@app/domain';
import { t } from '@app/i18n';
import { Banner, Button, Surface } from '@app/ui-web';
import { useEffect, useRef, useState } from 'react';
import {
  errorMessage,
  Failure,
  Form,
  KeepOnFailure,
  Loading,
  sharedStyles,
  StandalonePage,
  useSecretMutation,
  useRefreshSession,
  useSession,
  sessionIdentity,
  useSimpleMode,
  useUseCases,
} from '@/shared';
import { PinInput } from '../components/pin-input';
import { PinDots, PinKeypad } from '../components/pin-keypad';
import { stepPaths, useRedirect, useSignUpStep } from '../view-models/use-sign-up-step';

/** The key starts the screen over for another account: what was typed is not theirs. */
export function PinScreen() {
  return <PinSteps key={sessionIdentity(useSession().data)} />;
}

/**
 * First PIN only: once there is one, this step is behind the guardian. One value at a time: the PIN,
 * then the same PIN again.
 */
function PinSteps() {
  const useCases = useUseCases();
  const refreshSession = useRefreshSession();
  const simple = useSimpleMode();
  const { step, lastStep, failure, retry } = useSignUpStep();
  const [chosen, setChosen] = useState<string>();
  const [typed, setTyped] = useState('');
  const [error, setError] = useState<string>();
  const entry = useRef<HTMLDivElement>(null);
  const confirming = chosen !== undefined;
  const wasConfirming = useRef(confirming);
  const save = useSecretMutation(
    (value: string) => useCases.account.setGuardianPin.execute({ pin: value }),
    { onSuccess: refreshSession },
  );
  useRedirect(step && step !== 'pin' ? stepPaths[step] : undefined);

  // The field of the next step is a new one: without this the focus stays on the old button.
  useEffect(() => {
    if (wasConfirming.current === confirming) return;
    wasConfirming.current = confirming;
    entry.current?.querySelector('input')?.focus();
  }, [confirming]);

  function goTo(nextChosen: string | undefined) {
    setChosen(nextChosen);
    setTyped('');
    setError(undefined);
    save.reset();
  }

  function type(pin: string) {
    setError(undefined);
    setTyped(pin);
  }

  function submit() {
    if (!validateGuardianPin(typed).success) return setError(t('parents.pin.fourDigits'));
    if (!confirming) return goTo(typed);
    if (typed !== chosen) {
      setTyped('');
      return setError(t('parents.auth.pinMismatch'));
    }
    setError(undefined);
    return save.mutateAsync(typed);
  }

  const explanation = (
    <>
      {simple ? (
        <p className={sharedStyles.muted}>{t('parents.auth.stepOf', { current: 2, total: 4 })}</p>
      ) : null}
      <p className={sharedStyles.muted}>{t('parents.auth.pinDesc')}</p>
      {simple ? null : (
        <Surface tone="sky" padding={3}>
          <div className={sharedStyles.stack}>
            <strong>{t('parents.pin.whyTitle')}</strong>
            <span>{t('parents.pin.whyChild')}</span>
            <span>{t('parents.pin.whyChoose')}</span>
          </div>
        </Surface>
      )}
    </>
  );

  function content() {
    if (lastStep !== 'pin') {
      return failure ? <Failure cause={failure} onRetry={retry} /> : <Loading />;
    }
    return (
      <KeepOnFailure failure={failure} onRetry={retry}>
        <Form onSubmit={submit}>
          <div ref={entry} className={sharedStyles.stack}>
            <PinDots value={typed} />
            <PinInput
              key={confirming ? 'confirmation' : 'pin'}
              label={confirming ? t('parents.pin.confirmLabel') : t('parents.pin.label')}
              value={typed}
              onChangeText={type}
              error={error}
            />
            <PinKeypad value={typed} onChange={type} />
          </div>
          {save.error ? <Banner tone="danger" message={errorMessage(save.error)} /> : null}
          <Button
            submit
            label={confirming ? t('parents.auth.pinNext') : t('common.actions.continue')}
            loading={save.isPending}
          />
          {confirming ? (
            <Button
              variant="quiet"
              label={t('parents.pin.startOver')}
              onPress={() => goTo(undefined)}
            />
          ) : null}
        </Form>
      </KeepOnFailure>
    );
  }

  return (
    <StandalonePage
      title={confirming ? t('parents.pin.confirmTitle') : t('parents.auth.pinTitle')}
      width="wide"
      aside={explanation}
    >
      {content()}
    </StandalonePage>
  );
}
