'use client';

import type { CurrentSession } from '@app/application';
import { t } from '@app/i18n';
import { Banner, Button, TextField } from '@app/ui-web';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import {
  errorMessage,
  Failure,
  failureCode,
  Form,
  Loading,
  safeReturnPath,
  sharedStyles,
  StandalonePage,
  useAppMutation,
  useRefreshSession,
  useSession,
  useUseCases,
} from '@/shared';
import { PasswordField } from '../components/password-field';
import { emailError } from '../validation';
import { useRedirect } from '../view-models/use-sign-up-step';

function destinationOf(session: CurrentSession, next: string | undefined) {
  switch (session.status) {
    case 'SIGNED_OUT':
      return undefined;
    case 'PASSWORD_RECOVERY':
      return '/nova-senha';
    case 'NO_FAMILY':
      // Who has no family yet may be on the way to joining one.
      if (session.user.isAnonymous) return undefined;
      return next?.startsWith('/convite/') ? next : '/cadastro';
    default:
      return next ?? '/painel';
  }
}

export function SignInScreen() {
  const useCases = useUseCases();
  const session = useSession();
  const refreshSession = useRefreshSession();
  const searchParams = useSearchParams();
  // Read once: the address changes as soon as the redirect starts.
  const [next] = useState(() => safeReturnPath(searchParams.get('next')));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const signIn = useAppMutation(
    (credentials: { email: string; password: string }) =>
      useCases.account.signIn.execute(credentials),
    { onSuccess: refreshSession },
  );
  const destination =
    session.data && !session.isError ? destinationOf(session.data, next) : undefined;
  useRedirect(destination);

  function submit() {
    const emailMessage = emailError(email);
    const passwordMessage = password ? undefined : t('parents.auth.passwordMissing');
    setErrors({
      ...(emailMessage ? { email: emailMessage } : {}),
      ...(passwordMessage ? { password: passwordMessage } : {}),
    });
    if (emailMessage || passwordMessage) return;
    return signIn.mutateAsync({ email: email.trim(), password });
  }

  function content() {
    if (session.isError) return <Failure cause={session.error} onRetry={session.refetch} />;
    if (!session.data || destination) return <Loading />;
    return (
      <>
        <Form onSubmit={submit}>
          <TextField
            label={t('parents.auth.email')}
            requiredMark={t('common.form.required')}
            value={email}
            onChangeText={setEmail}
            keyboardType="email"
            autoComplete="email"
            required
            {...(errors.email ? { error: errors.email } : {})}
          />
          <PasswordField
            label={t('parents.auth.password')}
            value={password}
            onChangeText={setPassword}
            autoComplete="current-password"
            error={errors.password}
          />
          {signIn.error ? (
            <Banner
              tone="danger"
              message={
                failureCode(signIn.error) === 'INVALID_CREDENTIALS'
                  ? t('parents.auth.signInError')
                  : errorMessage(signIn.error)
              }
            />
          ) : null}
          <div className={sharedStyles.actions}>
            <Button submit label={t('parents.auth.signIn')} loading={signIn.isPending} />
            <Link className={sharedStyles.link} href="/recuperar-senha">
              {t('parents.auth.forgot')}
            </Link>
          </div>
        </Form>
        <p className={sharedStyles.actions}>
          <span className={sharedStyles.muted}>{t('parents.auth.firstTime')}</span>
          <Link className={sharedStyles.link} href="/cadastro">
            {t('parents.auth.signUp')}
          </Link>
        </p>
      </>
    );
  }

  return <StandalonePage title={t('parents.auth.signInTitle')}>{content()}</StandalonePage>;
}
