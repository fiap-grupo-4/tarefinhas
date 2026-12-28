'use client';

import { t } from '@app/i18n';
import { Banner, Button, TextField } from '@app/ui-web';
import Link from 'next/link';
import { useState } from 'react';
import { errorMessage, failureCode, Form, sharedStyles } from '@/shared';
import { emailError, hasErrors, nameError, newPasswordError } from '../validation';
import { ConsentField } from './consent-field';
import { PasswordField } from './password-field';

export interface NewAccount {
  displayName: string;
  email: string;
  password: string;
}

export function NewAccountForm({
  submitLabel,
  pending,
  failure,
  signInHref,
  onSubmit,
}: {
  submitLabel: string;
  pending: boolean;
  failure: unknown;
  signInHref: string;
  onSubmit: (account: NewAccount) => Promise<unknown>;
}) {
  const [account, setAccount] = useState<NewAccount>({ displayName: '', email: '', password: '' });
  const [accepted, setAccepted] = useState(false);
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const update = (field: keyof NewAccount) => (value: string) =>
    setAccount((current) => ({ ...current, [field]: value }));

  const emailTaken = failureCode(failure) === 'EMAIL_ALREADY_REGISTERED';
  const emailMessage = errors.email ?? (emailTaken ? t('parents.auth.emailUsed') : undefined);

  function submit() {
    const found = {
      displayName: nameError(account.displayName),
      email: emailError(account.email),
      password: newPasswordError(account.password),
      consent: accepted ? undefined : t('parents.auth.consentMissing'),
    };
    setErrors(found);
    if (hasErrors(found)) return;
    return onSubmit({ ...account, email: account.email.trim() });
  }

  return (
    <Form onSubmit={submit}>
      <TextField
        label={t('parents.auth.name')}
        value={account.displayName}
        onChangeText={update('displayName')}
        autoComplete="name"
        required
        {...(errors.displayName ? { error: errors.displayName } : {})}
      />
      <TextField
        label={t('parents.auth.email')}
        value={account.email}
        onChangeText={update('email')}
        keyboardType="email"
        autoComplete="email"
        required
        {...(emailMessage ? { error: emailMessage } : {})}
      />
      {emailTaken ? (
        <p className={sharedStyles.actions}>
          <Link className={sharedStyles.link} href={signInHref}>
            {t('parents.auth.signIn')}
          </Link>
          <Link className={sharedStyles.link} href="/recuperar-senha">
            {t('parents.auth.recoverLink')}
          </Link>
        </p>
      ) : null}
      <PasswordField
        label={t('parents.auth.password')}
        value={account.password}
        onChangeText={update('password')}
        autoComplete="new-password"
        helperText={t('parents.auth.weakPassword')}
        error={errors.password}
      />
      <ConsentField checked={accepted} onCheckedChange={setAccepted} error={errors.consent} />
      {failure && !emailTaken ? <Banner tone="danger" message={errorMessage(failure)} /> : null}
      <Button submit label={submitLabel} loading={pending} />
    </Form>
  );
}
