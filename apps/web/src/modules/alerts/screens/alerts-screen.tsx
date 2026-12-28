'use client';

import type { HelpAnswer } from '@app/domain';
import { t } from '@app/i18n';
import { Banner, EmptyState, Heading } from '@app/ui-web';
import { useRef } from 'react';
import { errorMessage, focusHeading, Page, QueryState, sharedStyles } from '@/shared';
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

/** Help requests first, then the other notices, then the digest. A section without items has no heading. */
export function AlertsScreen() {
  const requests = useOpenHelpRequests();
  const notifications = useNotifications();
  const answer = useAnswerHelpRequest();
  const markRead = useMarkNotificationRead();
  const others = notifications.data?.filter(isOtherNotice);
  // A second press before the redraw must not send the same answer again: the key is reused by the view model.
  const sending = useRef(new Set<string>());

  function answerOnce(requestId: string, value: HelpAnswer) {
    if (sending.current.has(requestId)) return;
    sending.current.add(requestId);
    answer.mutate(
      { helpRequestId: requestId, answer: value },
      {
        onSuccess: () => focusHeading(),
        onSettled: () => sending.current.delete(requestId),
      },
    );
  }
  const nothingNew = requests.data?.length === 0 && others?.length === 0;

  return (
    <Page title={t('parents.titles.alerts')}>
      <p className={sharedStyles.muted}>{t('parents.alerts.subtitle')}</p>
      {nothingNew ? (
        <EmptyState
          title={t('parents.alerts.empty')}
          description={t('parents.alerts.emptySubtitle')}
        />
      ) : null}
      <QueryState query={requests} isEmpty={(list) => list.length === 0} empty={null}>
        {(list) => (
          <section className={sharedStyles.stack}>
            <Heading level={2}>{t('parents.alerts.helpSection')}</Heading>
            <ul className={sharedStyles.list}>
              {list.map((request) => (
                <li key={request.id}>
                  <HelpRequestItem
                    request={request}
                    pending={answer.isPending}
                    onAnswer={(value) => answerOnce(request.id, value)}
                  />
                </li>
              ))}
            </ul>
          </section>
        )}
      </QueryState>
      {answer.error ? <Banner tone="danger" message={errorMessage(answer.error)} /> : null}
      <QueryState
        query={{ ...notifications, data: others }}
        isEmpty={(list) => list.length === 0}
        empty={null}
      >
        {(list) => (
          <section className={sharedStyles.stack}>
            <Heading level={2}>{t('parents.alerts.othersSection')}</Heading>
            <ul className={sharedStyles.list}>
              {list.map((notification) => (
                <li key={notification.id}>
                  <NotificationRow
                    notification={notification}
                    pending={markRead.isPending}
                    onMarkRead={() =>
                      markRead.mutate(notification.id, { onSuccess: () => focusHeading() })
                    }
                  />
                </li>
              ))}
            </ul>
          </section>
        )}
      </QueryState>
      {markRead.error ? <Banner tone="danger" message={errorMessage(markRead.error)} /> : null}
      <DigestCard />
    </Page>
  );
}
