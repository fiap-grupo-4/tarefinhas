'use client';

import { t } from '@app/i18n';
import { Banner, Button, Surface, TextField } from '@app/ui-web';
import Link from 'next/link';
import { useState } from 'react';
import { errorMessage, failureCode, Form, sharedStyles, useFieldErrors } from '@/shared';
import { emailError, hasErrors, nameError, newPasswordError } from '../validation';
import { ConsentField } from './consent-field';
import { PasswordField } from './password-field';
import { PasswordRules } from './password-rules';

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
  const { errors, setErrors, correcting } = useFieldErrors<keyof NewAccount | 'consent'>();
  const [sentEmail, setSentEmail] = useState<string>();
  const update = (field: keyof NewAccount) =>
    correcting((value: string) => setAccount((current) => ({ ...current, [field]: value })), field);

  const refusedAsTaken = failureCode(failure) === 'EMAIL_ALREADY_REGISTERED';
  // The refusal is about the address that was sent, not about the one being typed now.
  const emailTaken = refusedAsTaken && account.email.trim() === sentEmail;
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
    setSentEmail(account.email.trim());
    return onSubmit({ ...account, email: account.email.trim() });
  }

  return (
    <Form onSubmit={submit}>
      <TextField
        label={t('parents.auth.name')}
        requiredMark={t('common.form.required')}
        value={account.displayName}
        onChangeText={update('displayName')}
        autoComplete="name"
        required
        {...(errors.displayName ? { error: errors.displayName } : {})}
      />
      <div className={sharedStyles.split}>
        <TextField
          label={t('parents.auth.email')}
          requiredMark={t('common.form.required')}
          value={account.email}
          onChangeText={update('email')}
          keyboardType="email"
          autoComplete="email"
          required
          {...(emailMessage ? { error: emailMessage } : {})}
        />
        {emailTaken ? (
          <Surface tone="sky" padding={3}>
            <p className={sharedStyles.actions}>
              <Link className={sharedStyles.primaryLink} href={signInHref}>
                {t('parents.auth.signIn')}
              </Link>
              <Link className={sharedStyles.secondaryLink} href="/recuperar-senha">
                {t('parents.auth.recoverLink')}
              </Link>
            </p>
          </Surface>
        ) : null}
      </div>
      <div className={sharedStyles.split}>
        <PasswordField
          label={t('parents.auth.password')}
          value={account.password}
          onChangeText={update('password')}
          autoComplete="new-password"
          hint={t('parents.auth.weakPassword')}
          error={errors.password}
        />
        <PasswordRules password={account.password} />
      </div>
      <ConsentField
        checked={accepted}
        onCheckedChange={correcting(setAccepted, 'consent')}
        error={errors.consent}
      />
      {failure && !refusedAsTaken ? <Banner tone="danger" message={errorMessage(failure)} /> : null}
      <Button submit label={submitLabel} loading={pending} />
    </Form>
  );
}
