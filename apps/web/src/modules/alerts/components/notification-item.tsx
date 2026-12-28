'use client';

import type { NotificationItem } from '@app/application';
import { t } from '@app/i18n';
import { Button, Surface } from '@app/ui-web';
import { sharedStyles } from '@/shared';
import { noticeTone, notificationLabel } from '../view-models/notification-label';
import { minutesSince } from '../view-models/time';

export function NotificationRow({
  notification,
  pending,
  onMarkRead,
}: {
  notification: NotificationItem;
  pending: boolean;
  onMarkRead: () => void;
}) {
  const unread = notification.readAt === undefined;
  return (
    <Surface tone={noticeTone(notification.kind)} padding={4}>
      <article className={sharedStyles.row}>
        <div className={sharedStyles.identity}>
          <p className={sharedStyles.text}>
            {notificationLabel(notification.kind)}
            {unread ? <strong> · {t('parents.alerts.unread')}</strong> : null}
          </p>
          <p className={sharedStyles.muted}>
            {t('parents.help.when', { minutes: minutesSince(notification.createdAt) })}
          </p>
        </div>
        {unread ? (
          <div className={sharedStyles.actions}>
            <Button
              variant="secondary"
              label={t('parents.alerts.markRead')}
              disabled={pending}
              onPress={onMarkRead}
            />
          </div>
        ) : null}
      </article>
    </Surface>
  );
}
