import { t, type MessageKey } from '@app/i18n';
import type { NotificationItem } from '@app/application';

const labelKeys: Record<string, MessageKey> = {
  DAILY_DIGEST: 'parents.alerts.kindDigest',
  HELP_ANSWERED: 'parents.alerts.kindHelpAnswered',
};

export function notificationLabel(kind: string): string {
  const key = labelKeys[kind];
  return key ? t(key) : t('parents.alerts.kindOther');
}

/** A new help request already has its own row in the help section, so it is not repeated here. */
export function isOtherNotice(notification: NotificationItem): boolean {
  return notification.kind !== 'HELP_REQUESTED';
}

/** Digest notices read as information; the rest of the family's notices as plain good news. */
export function noticeTone(kind: string): 'sky' | 'mint' {
  return kind === 'DAILY_DIGEST' ? 'sky' : 'mint';
}
