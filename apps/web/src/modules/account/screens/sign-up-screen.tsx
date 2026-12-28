'use client';

import { t } from '@app/i18n';
import { Banner, Button, TextField } from '@app/ui-web';
import Link from 'next/link';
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
  useSignOut,
  useSimpleMode,
  useServices,
  useFieldErrors,
  useSecretMutation,
  KeepOnFailure,
  sessionIdentity,
} from '@/shared';
import { ConsentField } from '../components/consent-field';
import { NewAccountForm, type NewAccount } from '../components/new-account-form';
import { stepPaths, useRedirect, useSignUpStep } from '../view-models/use-sign-up-step';
import { hasErrors, nameError } from '../validation';

function FamilyForm({
  pending,
  failure,
  onSubmit,
}: {
  pending: boolean;
  failure: unknown;
  onSubmit: (displayName: string) => Promise<unknown>;
}) {
  const [displayName, setDisplayName] = useState('');
  const [accepted, setAccepted] = useState(false);
  const { errors, setErrors, correcting } = useFieldErrors<'displayName' | 'consent'>();
  const signOut = useSignOut();

  function submit() {
    const found = {
      displayName: nameError(displayName),
      consent: accepted ? undefined : t('parents.auth.consentMissing'),
    };
    setErrors(found);
    if (!hasErrors(found)) return onSubmit(displayName.trim());
  }

  return (
    <Form onSubmit={submit}>
      <p className={sharedStyles.muted}>{t('parents.auth.familyStepDesc')}</p>
      <TextField
        label={t('parents.auth.name')}
        requiredMark={t('common.form.required')}
        value={displayName}
        onChangeText={correcting(setDisplayName, 'displayName')}
        autoComplete="name"
        required
        {...(errors.displayName ? { error: errors.displayName } : {})}
      />
      <ConsentField
        checked={accepted}
        onCheckedChange={correcting(setAccepted, 'consent')}
        error={errors.consent}
      />
      {failure ? <Banner tone="danger" message={errorMessage(failure)} /> : null}
      <Button submit label={t('parents.auth.createFamily')} loading={pending} />
      <Button variant="quiet" label={t('parents.auth.useOtherAccount')} onPress={signOut} />
    </Form>
  );
}

export function SignUpScreen() {
  const { useCases, createFamily: createOwnFamily } = useServices();
  const refreshSession = useRefreshSession();
  const simple = useSimpleMode();
  const { session, step, lastStep, failure, retry } = useSignUpStep();

  const familyName = (name: string) => t('parents.auth.defaultFamilyName', { name });
  const createAccount = useSecretMutation((account: NewAccount) =>
    useCases.account.createFamily.execute({
      ...account,
      familyName: familyName(account.displayName.trim()),
      acceptedTerms: true,
    }),
  );
  const createFamily = useAppMutation((displayName: string) =>
    createOwnFamily({ familyName: familyName(displayName), displayName }),
  );

  // While the account is being created the session passes through states of no interest here.
  const busy = createAccount.isPending || createFamily.isPending;
  const destination =
    busy || !step || stepPaths[step] === '/cadastro' ? undefined : stepPaths[step];
  useRedirect(destination);

  const title =
    lastStep === 'family' && !busy
      ? t('parents.auth.familyStepTitle')
      : t('parents.auth.signUpTitle');

  function content() {
    if (!session || destination) return <Loading />;
    if (lastStep === 'family' && !createAccount.isPending) {
      return (
        <FamilyForm
          key={sessionIdentity(session)}
          pending={createFamily.isPending}
          failure={createFamily.error ?? createAccount.error}
          onSubmit={(displayName) => createFamily.mutateAsync(displayName).finally(refreshSession)}
        />
      );
    }
    return (
      <>
        {simple ? (
          <p className={sharedStyles.muted}>{t('parents.auth.stepOf', { current: 1, total: 4 })}</p>
        ) : (
          <p className={sharedStyles.muted}>{t('parents.auth.signUpDesc')}</p>
        )}
        <NewAccountForm
          submitLabel={t('parents.auth.signUpCta')}
          pending={createAccount.isPending}
          failure={createAccount.error}
          signInHref="/entrar"
          onSubmit={(account) => createAccount.mutateAsync(account).finally(refreshSession)}
        />
        <Link className={sharedStyles.link} href="/entrar">
          {t('parents.auth.haveAccount')}
        </Link>
      </>
    );
  }

  return (
    <StandalonePage title={title} width="medium">
      {failure && !lastStep ? (
        <Failure cause={failure} onRetry={retry} />
      ) : (
        <KeepOnFailure failure={failure} onRetry={retry}>
          {content()}
        </KeepOnFailure>
      )}
    </StandalonePage>
  );
}
