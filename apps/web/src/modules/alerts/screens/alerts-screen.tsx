'use client';

import { t } from '@app/i18n';
import { EmptyState, Heading } from '@app/ui-web';
import { Page, QueryState, sharedStyles } from '@/shared';
import { DigestCard } from '../components/digest-card';
import { HelpRequestItem } from '../components/help-request-item';
import { NotificationRow } from '../components/notification-item';
import { isOtherNotice } from '../view-models/notification-label';
import {
  useAnswerHelpRequest,
  useMarkNotificationRead,
  useNotifications,
  useOpenHelpRequests,
} from '../view-models/use-alerts';

export function AlertsScreen() {
  const requests = useOpenHelpRequests();
  const notifications = useNotifications();
  const answer = useAnswerHelpRequest();
  const markRead = useMarkNotificationRead();
  const others = notifications.data?.filter(isOtherNotice);
  const nothingNew = requests.data?.length === 0 && others?.length === 0;

  return (
    <Page title={t('parents.titles.alerts')}>
      <p className={sharedStyles.muted}>{t('parents.alerts.subtitle')}</p>
      <DigestCard />
      {nothingNew ? (
        <EmptyState
          title={t('parents.alerts.empty')}
          description={t('parents.alerts.emptySubtitle')}
        />
      ) : (
        <>
          <section className={sharedStyles.stack}>
            <Heading level={2}>{t('parents.alerts.helpSection')}</Heading>
            <QueryState query={requests} isEmpty={(list) => list.length === 0} empty={null}>
              {(list) => (
                <ul className={sharedStyles.list}>
                  {list.map((request) => (
                    <li key={request.id}>
                      <HelpRequestItem
                        request={request}
                        pending={answer.isPending}
                        onAnswer={(value) =>
                          answer.mutate({ helpRequestId: request.id, answer: value })
                        }
                      />
                    </li>
                  ))}
                </ul>
              )}
            </QueryState>
          </section>
          <section className={sharedStyles.stack}>
            <Heading level={2}>{t('parents.alerts.othersSection')}</Heading>
            <QueryState
              query={{ ...notifications, data: others }}
              isEmpty={(list) => list.length === 0}
              empty={null}
            >
              {(list) => (
                <ul className={sharedStyles.list}>
                  {list.map((notification) => (
                    <li key={notification.id}>
                      <NotificationRow
                        notification={notification}
                        pending={markRead.isPending}
                        onMarkRead={() => markRead.mutate(notification.id)}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </QueryState>
          </section>
        </>
      )}
    </Page>
  );
}
