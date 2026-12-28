'use client';

import { t } from '@app/i18n';
import { Banner, Button, TextField } from '@app/ui-web';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import {
  errorMessage,
  failureCode,
  Form,
  queryKeys,
  sharedStyles,
  useAppMutation,
  useSimpleMode,
  useToast,
  useUseCases,
} from '@/shared';
import { formatDate } from '../format';

function InviteLink({ url, expiresAt }: { url: string; expiresAt: string }) {
  const simple = useSimpleMode();
  const { show } = useToast();

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      show(t('parents.family.linkCopied'));
    } catch {
      show(t('parents.family.linkCopyFailed'), 'attention');
    }
  }

  return (
    <div className={sharedStyles.stack}>
      <TextField
        label={t('parents.family.linkLabel')}
        value={url}
        onChangeText={() => {}}
        helperText={t('parents.family.linkValid', { date: formatDate(expiresAt) })}
      />
      <p className={sharedStyles.text}>{t('parents.family.linkOnce')}</p>
      <div className={sharedStyles.actions}>
        <Button label={t('parents.family.copy')} onPress={copy} />
        {simple ? null : (
          <a
            className={sharedStyles.link}
            href={`mailto:?subject=${encodeURIComponent(t('parents.family.mailSubject'))}&body=${encodeURIComponent(url)}`}
          >
            {t('parents.family.sendEmail')}
          </a>
        )}
      </div>
    </div>
  );
}

export function InviteForm() {
  const useCases = useUseCases();
  const queryClient = useQueryClient();
  const [email, setEmail] = useState('');
  const invite = useAppMutation(
    (address: string) => useCases.account.inviteGuardian.execute({ email: address }),
    { onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.invites }) },
  );
  const invalidEmail = failureCode(invite.error) === 'INVALID_EMAIL';

  return (
    <div className={sharedStyles.stack}>
      <Form onSubmit={() => invite.mutateAsync(email)}>
        <TextField
          label={`${t('parents.family.inviteEmail')} ${t('common.form.optional')}`}
          value={email}
          onChangeText={(typed) => {
            if (invite.error) invite.reset();
            setEmail(typed);
          }}
          keyboardType="email"
          autoComplete="off"
          helperText={t('parents.family.inviteReason')}
          {...(invalidEmail ? { error: errorMessage(invite.error) } : {})}
        />
        {invite.error && !invalidEmail ? (
          <Banner tone="danger" message={errorMessage(invite.error)} />
        ) : null}
        <Button
          submit
          iconName="plus"
          label={t('parents.family.createInvite')}
          loading={invite.isPending}
        />
      </Form>
      {invite.data ? <InviteLink url={invite.data.url} expiresAt={invite.data.expiresAt} /> : null}
    </div>
  );
}
