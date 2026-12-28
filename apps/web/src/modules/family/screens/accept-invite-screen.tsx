'use client';

import { t } from '@app/i18n';
import { Banner, Button, TextField } from '@app/ui-web';
import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { nameError, NewAccountForm, type NewAccount } from '@/modules/account';
import {
  errorMessage,
  Failure,
  failureCode,
  Form,
  Loading,
  sharedStyles,
  StandalonePage,
  unwrap,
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
  onJoin,
}: {
  pending: boolean;
  onJoin: (displayName: string) => Promise<unknown>;
}) {
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState<string>();
  const signOut = useSignOut();

  function submit() {
    const message = nameError(displayName);
    setError(message);
    if (!message) return onJoin(displayName.trim());
  }

  return (
    <Form onSubmit={submit}>
      <TextField
        label={t('parents.auth.name')}
        value={displayName}
        onChangeText={setDisplayName}
        autoComplete="name"
        required
        {...(error ? { error } : {})}
      />
      <Button submit label={t('parents.family.join')} loading={pending} />
      <Button variant="quiet" label={t('parents.auth.useOtherAccount')} onPress={signOut} />
    </Form>
  );
}

export function AcceptInviteScreen({ token }: { token: string }) {
  const { useCases, registerAccount } = useServices();
  const session = useSession();
  const refreshSession = useRefreshSession();
  const router = useRouter();
  const signOut = useSignOut();
  const { show } = useToast();
  const join = useMutation({
    mutationFn: async ({ displayName, account }: { displayName: string; account?: NewAccount }) => {
      if (account) {
        await unwrap(registerAccount({ email: account.email, password: account.password }));
      }
      return unwrap(useCases.account.acceptInvite.execute({ token, displayName }));
    },
    // Also after a refusal: the account may have been created before it.
    onSettled: refreshSession,
  });

  useEffect(() => {
    if (!join.isSuccess) return;
    show(t('parents.family.joined'));
    router.replace('/painel');
  }, [join.isSuccess, router, show]);

  const status = session.data?.status;
  const signInHref = `/entrar?next=${encodeURIComponent(`/convite/${token}`)}`;
  // A refused invite is explained once; the account-specific errors belong to the form.
  const emailTaken = failureCode(join.error) === 'EMAIL_ALREADY_REGISTERED';
  const refusal = join.error && !emailTaken ? inviteFailure(join.error) : undefined;

  function content() {
    if (session.isError) return <Failure cause={session.error} onRetry={session.refetch} />;
    if (!session.data || join.isSuccess) return <Loading />;
    const { data } = session;

    // While a new account joins, the session passes through states that must not swap the form
    // away: what was typed stays if the server refuses it.
    const creatingAccount = join.isPending && join.variables.account !== undefined;
    if (data.status === 'SIGNED_OUT' || creatingAccount) {
      return (
        <>
          <Link className={sharedStyles.link} href={signInHref}>
            {t('parents.family.haveAccountSignIn')}
          </Link>
          <p className={sharedStyles.muted}>{t('parents.family.noAccountYet')}</p>
          <NewAccountForm
            submitLabel={t('parents.family.createAndJoin')}
            pending={join.isPending}
            failure={join.error}
            signInHref={signInHref}
            onSubmit={(account) =>
              join.mutateAsync({ displayName: account.displayName.trim(), account })
            }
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
            pending={join.isPending}
            onJoin={(displayName) => join.mutateAsync({ displayName })}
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
              onPress={signOut}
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
      {content()}
    </StandalonePage>
  );
}
