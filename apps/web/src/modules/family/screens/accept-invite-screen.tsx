'use client';

import { t } from '@app/i18n';
import { Banner, Button, TextField } from '@app/ui-web';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ConsentField, nameError, NewAccountForm, type NewAccount } from '@/modules/account';
import {
  errorMessage,
  Failure,
  failureCode,
  Form,
  Loading,
  sharedStyles,
  StandalonePage,
  useFieldErrors,
  useSecretMutation,
  KeepOnFailure,
  sessionIdentity,
  useRefreshSession,
  useServices,
  useSession,
  useSignOut,
  useToast,
} from '@/shared';

// The server calls a link cut short or mistyped invalid data: to the guest it does not exist.
const inviteFailure = (cause: unknown) =>
  ['NOT_FOUND', 'VALIDATION_ERROR'].includes(failureCode(cause) ?? '')
    ? t('parents.family.notFound')
    : errorMessage(cause);

function JoinForm({
  pending,
  onUseOtherAccount,
  onJoin,
}: {
  pending: boolean;
  onUseOtherAccount: () => void;
  onJoin: (displayName: string) => Promise<unknown>;
}) {
  const [displayName, setDisplayName] = useState('');
  const [accepted, setAccepted] = useState(false);
  const { errors, setErrors, correcting } = useFieldErrors<'displayName' | 'consent'>();

  function submit() {
    const message = nameError(displayName);
    setErrors({
      displayName: message,
      consent: accepted ? undefined : t('parents.auth.consentMissing'),
    });
    if (!message && accepted) return onJoin(displayName.trim());
  }

  return (
    <Form onSubmit={submit}>
      <TextField
        label={t('parents.auth.name')}
        value={displayName}
        onChangeText={correcting(setDisplayName, 'displayName')}
        autoComplete="name"
        required
        requiredMark={t('common.form.required')}
        {...(errors.displayName ? { error: errors.displayName } : {})}
      />
      <ConsentField
        checked={accepted}
        onCheckedChange={correcting(setAccepted, 'consent')}
        error={errors.consent}
      />
      <Button submit label={t('parents.family.join')} loading={pending} />
      <Button
        variant="quiet"
        label={t('parents.auth.useOtherAccount')}
        onPress={onUseOtherAccount}
      />
    </Form>
  );
}

export function AcceptInviteScreen({ token }: { token: string }) {
  const { useCases, registerAccount } = useServices();
  const session = useSession();
  const refreshSession = useRefreshSession();
  const router = useRouter();
  const { show } = useToast();
  const [withNewAccount, setWithNewAccount] = useState(false);
  const join = useSecretMutation(
    async ({ displayName, account }: { displayName: string; account?: NewAccount }) => {
      if (account) {
        const registered = await registerAccount({
          email: account.email,
          password: account.password,
        });
        if (!registered.success) return registered;
      }
      return useCases.account.acceptInvite.execute({ token, displayName });
    },
    // Also after a refusal: the account may have been created before it.
    { onSettled: refreshSession },
  );

  useEffect(() => {
    if (!join.isSuccess) return;
    show(t('parents.family.joined'));
    router.replace('/painel');
  }, [join.isSuccess, router, show]);

  const status = session.data?.status;
  const signInHref = `/entrar?next=${encodeURIComponent(`/convite/${token}`)}`;
  const switchAccount = useSignOut(signInHref);
  // A refused invite is explained once; the account-specific errors belong to the form.
  const emailTaken = failureCode(join.error) === 'EMAIL_ALREADY_REGISTERED';
  const refusal = join.error && !emailTaken ? inviteFailure(join.error) : undefined;

  function content() {
    if (!session.data || join.isSuccess) return <Loading />;
    const { data } = session;

    // While a new account joins, the session passes through states that must not swap the form
    // away: what was typed stays if the server refuses it.
    const creatingAccount = join.isPending && withNewAccount;
    if (data.status === 'SIGNED_OUT' || creatingAccount) {
      return (
        <>
          <Link className={sharedStyles.primaryLink} href={signInHref}>
            {t('parents.family.haveAccountSignIn')}
          </Link>
          <p className={sharedStyles.muted}>{t('parents.family.noAccountYet')}</p>
          <NewAccountForm
            submitLabel={t('parents.family.createAndJoin')}
            pending={join.isPending}
            failure={join.error}
            signInHref={signInHref}
            onSubmit={(account) => {
              setWithNewAccount(true);
              return join.mutateAsync({ displayName: account.displayName.trim(), account });
            }}
          />
        </>
      );
    }
    switch (data.status) {
      case 'NO_FAMILY':
        if (data.user.isAnonymous) {
          return <p className={sharedStyles.text}>{t('parents.childDevice.description')}</p>;
        }
        return (
          <JoinForm
            key={sessionIdentity(data)}
            pending={join.isPending}
            onUseOtherAccount={switchAccount}
            onJoin={(displayName) => {
              setWithNewAccount(false);
              return join.mutateAsync({ displayName });
            }}
          />
        );
      case 'GUARDIAN':
        return (
          <>
            <p className={sharedStyles.text}>{t('parents.family.alreadyInFamily')}</p>
            <Link className={sharedStyles.link} href="/painel">
              {t('parents.pairing.backToPanel')}
            </Link>
            <Button
              variant="secondary"
              label={t('parents.auth.useOtherAccount')}
              onPress={switchAccount}
            />
          </>
        );
      case 'PASSWORD_RECOVERY':
        return (
          <Link className={sharedStyles.link} href="/nova-senha">
            {t('parents.recovery.newTitle')}
          </Link>
        );
      default:
        return <p className={sharedStyles.text}>{t('parents.childDevice.description')}</p>;
    }
  }

  return (
    <StandalonePage title={t('parents.family.acceptGenericTitle')}>
      {status === 'GUARDIAN' ? null : (
        <p className={sharedStyles.muted}>{t('parents.family.acceptGenericDesc')}</p>
      )}
      {refusal ? <Banner tone="danger" message={refusal} /> : null}
      {session.isError && !session.data ? (
        <Failure cause={session.error} onRetry={session.refetch} />
      ) : (
        <KeepOnFailure failure={session.error} onRetry={session.refetch}>
          {content()}
        </KeepOnFailure>
      )}
    </StandalonePage>
  );
}
