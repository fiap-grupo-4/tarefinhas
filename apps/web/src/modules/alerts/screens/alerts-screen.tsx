'use client';

import type { HelpRequestSummary, NotificationItem } from '@app/application';
import type { HelpAnswer } from '@app/domain';
import { t } from '@app/i18n';
import { Banner, EmptyState, Heading } from '@app/ui-web';
import { Page, QueryState, sharedStyles } from '@/shared';
import { DigestCard } from '../components/digest-card';
import { HelpRequestItem } from '../components/help-request-item';
import { NotificationRow } from '../components/notification-item';
import { isOtherNotice, notificationLabel } from '../view-models/notification-label';
import { useItemCommand } from '../view-models/use-item-command';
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
  const answers = useItemCommand();
  const notices = useItemCommand();
  const others = notifications.data?.filter(isOtherNotice);
  const nothingNew = requests.data?.length === 0 && others?.length === 0;
  const openRequestIds = new Set(requests.data?.map((request) => request.id));
  // A notice read elsewhere has no retry left: only the unread ones keep their failure.
  const unreadNoticeIds = new Set(
    others
      ?.filter((notification) => notification.readAt === undefined)
      .map((notification) => notification.id),
  );

  function answerRequest(request: HelpRequestSummary, value: HelpAnswer) {
    answers.run(
      request.id,
      () => answer.mutateAsync({ helpRequestId: request.id, answer: value }),
      t('parents.help.answerFailed', { name: request.childNickname, task: request.taskTitle }),
    );
  }

  function markAsRead(notification: NotificationItem) {
    notices.run(
      notification.id,
      () => markRead.mutateAsync(notification.id),
      t('parents.alerts.markReadFailed', { notice: notificationLabel(notification.kind) }),
    );
  }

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
                    pending={answers.running.has(request.id)}
                    onAnswer={(value) => answerRequest(request, value)}
                  />
                </li>
              ))}
            </ul>
          </section>
        )}
      </QueryState>
      {[...answers.failures].map(([id, message]) => (
        // A request that left the list was resolved by someone else: there is nothing to retry.
        <Banner
          key={id}
          tone="danger"
          message={openRequestIds.has(id) ? message : t('errors.HELP_REQUEST_CLOSED')}
        />
      ))}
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
                    pending={notices.running.has(notification.id)}
                    onMarkRead={() => markAsRead(notification)}
                  />
                </li>
              ))}
            </ul>
          </section>
        )}
      </QueryState>
      {[...notices.failures]
        .filter(([id]) => unreadNoticeIds.has(id))
        .map(([id, message]) => (
          <Banner key={id} tone="danger" message={message} />
        ))}
      <DigestCard />
    </Page>
  );
}
