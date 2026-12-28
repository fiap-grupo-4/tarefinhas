'use client';

import type { NotificationItem } from '@app/application';
import { t } from '@app/i18n';
import { Button, Surface } from '@app/ui-web';
import { sharedStyles } from '@/shared';
import { notificationLabel, noticeTone } from '../view-models/notification-label';
import { timeAgo } from '../view-models/time';
import { IconTile } from './icon-tile';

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
          <IconTile name="bell" />
          <div>
            <p className={sharedStyles.text}>
              {notificationLabel(notification.kind)}
              {unread ? <strong> · {t('parents.alerts.unread')}</strong> : null}
            </p>
            <p className={sharedStyles.muted}>{timeAgo(notification.createdAt)}</p>
          </div>
        </div>
        {unread ? (
          <div className={sharedStyles.actions}>
            <Button
              variant="secondary"
              label={t('parents.alerts.markRead')}
              busy={pending}
              onPress={() => {
                if (!pending) onMarkRead();
              }}
            />
          </div>
        ) : null}
      </article>
    </Surface>
  );
}
