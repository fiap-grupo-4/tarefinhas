'use client';

import { t } from '@app/i18n';
import { Avatar, Heading, Surface } from '@app/ui-web';
import Link from 'next/link';
import {
  Page,
  queryKeys,
  QueryState,
  sharedStyles,
  useAppQuery,
  useSimpleMode,
  useUseCases,
} from '@/shared';
import { InviteForm } from '../components/invite-form';
import { InviteList } from '../components/invite-list';

export function FamilyScreen() {
  const useCases = useUseCases();
  const simple = useSimpleMode();
  const guardians = useAppQuery(queryKeys.guardians, () =>
    useCases.account.listGuardians.execute(),
  );

  return (
    <Page title={t('parents.family.title')}>
      <Surface padding={5}>
        <div className={sharedStyles.stack}>
          <Heading level={2}>{t('parents.family.guardians')}</Heading>
          <QueryState query={guardians}>
            {(list) => (
              <ul className={sharedStyles.list}>
                {list.map((guardian) => (
                  <li key={guardian.id} className={sharedStyles.identity}>
                    <Avatar name={guardian.displayName} size={40} />
                    {/* One block of text: as two columns, each one broke inside the word. */}
                    <span>
                      {guardian.displayName}
                      {guardian.isCurrentUser ? (
                        <span className={sharedStyles.muted}> ({t('parents.family.you')})</span>
                      ) : null}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </QueryState>
          {simple ? null : (
            <p className={sharedStyles.muted}>{t('parents.family.samePermissions')}</p>
          )}
          <Link className={sharedStyles.link} href="/confirmacoes/historico">
            {t('parents.family.historyLink')}
          </Link>
        </div>
      </Surface>
      <Surface padding={5}>
        <div className={sharedStyles.stack}>
          <Heading level={2}>{t('parents.family.invite')}</Heading>
          <InviteForm />
        </div>
      </Surface>
      <Surface padding={5}>
        <div className={sharedStyles.stack}>
          <Heading level={2}>{t('parents.family.invitesTitle')}</Heading>
          <InviteList />
        </div>
      </Surface>
    </Page>
  );
}
