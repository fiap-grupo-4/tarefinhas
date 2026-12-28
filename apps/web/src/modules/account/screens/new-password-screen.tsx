'use client';

import { t } from '@app/i18n';
import { Banner, Button } from '@app/ui-web';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  errorMessage,
  Failure,
  Form,
  KeepOnFailure,
  Loading,
  sharedStyles,
  StandalonePage,
  useFieldErrors,
  useSecretMutation,
  useRefreshSession,
  useSession,
  useSignOut,
  useToast,
  useUseCases,
} from '@/shared';
import { PasswordField } from '../components/password-field';
import { hasErrors, newPasswordError } from '../validation';
import { useRecoveryLink } from '../view-models/use-recovery-link';

export function NewPasswordScreen() {
  const useCases = useUseCases();
  const link = useRecoveryLink();
  const session = useSession();
  const refreshSession = useRefreshSession();
  const router = useRouter();
  const signOut = useSignOut();
  const { show } = useToast();
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const { errors, setErrors, correcting } = useFieldErrors<'password' | 'confirmation'>();
  const save = useSecretMutation(
    (value: string) => useCases.account.updatePassword.execute({ password: value }),
    {
      // The guard must already see a guardian when the panel opens.
      onSuccess: async () => {
        await refreshSession();
        show(t('parents.recovery.saved'));
        router.replace('/painel');
      },
    },
  );

  function submit() {
    const found = {
      password: newPasswordError(password),
      confirmation: password === confirmation ? undefined : t('parents.recovery.passwordsDiffer'),
    };
    setErrors(found);
    if (!hasErrors(found)) return save.mutateAsync(password);
  }

  const askAgain = (
    <Link className={sharedStyles.link} href="/recuperar-senha">
      {t('parents.recovery.askAgain')}
    </Link>
  );

  function content() {
    if (link.pending) {
      return (
        <>
          <p className={sharedStyles.muted}>{t('parents.recovery.opening')}</p>
          <Loading />
        </>
      );
    }
    if (link.failure) {
      return (
        <>
          <Banner tone="danger" message={errorMessage(link.failure)} />
          {askAgain}
        </>
      );
    }
    if (session.isError && !session.data) {
      return <Failure cause={session.error} onRetry={session.refetch} />;
    }
    return (
      <KeepOnFailure failure={session.error} onRetry={session.refetch}>
        {passwordStep()}
      </KeepOnFailure>
    );
  }

  function passwordStep() {
    if (!session.data || save.isSuccess) return <Loading />;
    // Only a recovery link leads here: a signed-in guardian cannot change the password without one.
    if (session.data.status !== 'PASSWORD_RECOVERY') {
      return (
        <>
          <p className={sharedStyles.text}>{t('parents.recovery.noLink')}</p>
          {askAgain}
        </>
      );
    }
    return (
      <Form onSubmit={submit}>
        <PasswordField
          label={t('parents.recovery.newPassword')}
          value={password}
          onChangeText={correcting(setPassword, 'password', 'confirmation')}
          autoComplete="new-password"
          helperText={t('parents.auth.weakPassword')}
          error={errors.password}
        />
        <PasswordField
          label={t('parents.recovery.confirmPassword')}
          value={confirmation}
          onChangeText={correcting(setConfirmation, 'confirmation')}
          autoComplete="new-password"
          error={errors.confirmation}
        />
        {save.error ? <Banner tone="danger" message={errorMessage(save.error)} /> : null}
        <Button submit label={t('parents.recovery.save')} loading={save.isPending} />
        <Button variant="quiet" label={t('parents.auth.useOtherAccount')} onPress={signOut} />
      </Form>
    );
  }

  return <StandalonePage title={t('parents.recovery.newTitle')}>{content()}</StandalonePage>;
}
