'use client';

import type { InviteSummary } from '@app/application';
import { t, type MessageKey } from '@app/i18n';
import { Banner, Button, Dialog, Surface } from '@app/ui-web';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import {
  errorMessage,
  queryKeys,
  QueryState,
  sharedStyles,
  useAppMutation,
  useAppQuery,
  useToast,
  useUseCases,
} from '@/shared';
import { formatDate, formatDateTime } from '../format';

const emailOf = (invite: InviteSummary) => invite.email ?? t('parents.family.noEmail');

/** Without an e-mail, only the validity tells one invite from another. */
const cancelName = ({ email, expiresAt }: InviteSummary) =>
  email
    ? t('parents.family.cancelName', { email })
    : t('parents.family.cancelNameNoEmail', { date: formatDateTime(expiresAt) });

export function InviteList() {
  const useCases = useUseCases();
  const queryClient = useQueryClient();
  const { show } = useToast();
  const [cancelling, setCancelling] = useState<InviteSummary>();
  const invites = useAppQuery(queryKeys.invites, () => useCases.account.listInvites.execute());
  const cancel = useAppMutation(
    (inviteId: string) => useCases.account.cancelInvite.execute({ inviteId }),
    {
      onSuccess: async () => {
        await queryClient.invalidateQueries({ queryKey: queryKeys.invites });
        setCancelling(undefined);
        show(t('parents.family.inviteCancelled'));
      },
    },
  );

  return (
    <>
      <QueryState
        query={invites}
        isEmpty={(list) => list.length === 0}
        empty={<p className={sharedStyles.muted}>{t('parents.family.noInvites')}</p>}
      >
        {(list) => (
          <ul className={sharedStyles.list}>
            {list.map((invite) => (
              <li key={invite.id}>
                <Surface tone={invite.status === 'PENDING' ? 'vanilla' : 'card'} padding={3}>
                  <div className={sharedStyles.row}>
                    <div>
                      <strong>{emailOf(invite)}</strong>
                      <p className={sharedStyles.muted}>
                        <span>{t(`parents.family.status${invite.status}` as MessageKey)}</span>
                        {invite.status === 'PENDING' ? (
                          <span>
                            {' · '}
                            {t('parents.family.validUntil', { date: formatDate(invite.expiresAt) })}
                          </span>
                        ) : null}
                      </p>
                    </div>
                    {invite.status === 'PENDING' ? (
                      <Button
                        variant="secondary"
                        label={t('parents.family.cancelInvite')}
                        accessibilityLabel={cancelName(invite)}
                        onPress={() => {
                          cancel.reset();
                          setCancelling(invite);
                        }}
                      />
                    ) : null}
                  </div>
                </Surface>
              </li>
            ))}
          </ul>
        )}
      </QueryState>
      <Dialog
        open={cancelling !== undefined}
        title={t('parents.family.cancelTitle')}
        description={t('parents.family.cancelDesc')}
        onClose={() => setCancelling(undefined)}
        closeLabel={t('common.actions.close')}
        primaryAction={{
          label: t('parents.family.cancelInvite'),
          // Not disabled while asking: that would throw the focus out of the dialog.
          busy: cancel.isPending,
          onPress: () => cancelling && !cancel.isPending && cancel.mutate(cancelling.id),
        }}
        secondaryAction={{
          label: t('parents.family.keep'),
          onPress: () => setCancelling(undefined),
        }}
      >
        {cancel.error ? <Banner tone="danger" message={errorMessage(cancel.error)} /> : null}
      </Dialog>
    </>
  );
}
