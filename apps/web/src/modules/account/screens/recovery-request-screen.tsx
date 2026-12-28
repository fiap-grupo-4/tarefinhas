'use client';

import { t } from '@app/i18n';
import { Banner, Button, TextField } from '@app/ui-web';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  errorMessage,
  failureCode,
  Form,
  sharedStyles,
  StandalonePage,
  useAppMutation,
  useUseCases,
} from '@/shared';
import { emailError } from '../validation';

/** The server accepts one request a minute, and each new link cancels the one before. */
const LOCK_MS = 60_000;

export function RecoveryRequestScreen() {
  const useCases = useUseCases();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string>();
  const [lockedAddress, setLockedAddress] = useState<string>();
  const send = useAppMutation((address: string) =>
    useCases.account.requestPasswordReset.execute({
      email: address,
      redirectTo: `${window.location.origin}/nova-senha`,
    }),
  );
  const alreadySent = failureCode(send.error) === 'RATE_LIMITED';
  const locked = lockedAddress === email.trim() && (send.isSuccess || alreadySent);

  useEffect(() => {
    if (!lockedAddress) return;
    const timeout = setTimeout(() => setLockedAddress(undefined), LOCK_MS);
    return () => clearTimeout(timeout);
  }, [lockedAddress]);

  function submit() {
    if (locked) return;
    const message = emailError(email);
    setError(message);
    if (message) return;
    setLockedAddress(email.trim());
    return send.mutateAsync(email.trim());
  }

  return (
    <StandalonePage title={t('parents.auth.recoverTitle')}>
      <p className={sharedStyles.muted}>{t('parents.auth.recoverDesc')}</p>
      <Form onSubmit={submit}>
        <TextField
          label={t('parents.auth.email')}
          value={email}
          onChangeText={(typed) => {
            setError(undefined);
            setEmail(typed);
          }}
          keyboardType="email"
          autoComplete="email"
          required
          requiredMark={t('common.form.required')}
          {...(error ? { error } : {})}
        />
        {send.isSuccess ? (
          <>
            <Banner
              tone="success"
              message={t('parents.auth.recoverSent', { email: send.variables })}
            />
            <p className={sharedStyles.text}>{t('parents.recovery.sentLatest')}</p>
          </>
        ) : null}
        {alreadySent ? (
          <Banner tone="info" message={t('parents.recovery.alreadySent')} />
        ) : send.error ? (
          <Banner tone="danger" message={errorMessage(send.error)} />
        ) : null}
        <Button
          submit
          label={t('parents.recovery.send')}
          loading={send.isPending}
          disabled={locked}
        />
      </Form>
      <Link className={sharedStyles.link} href="/entrar">
        {t('parents.auth.backToSignIn')}
      </Link>
    </StandalonePage>
  );
}
