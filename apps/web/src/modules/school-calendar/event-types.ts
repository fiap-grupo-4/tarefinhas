import type { SchoolEventType } from '@app/domain';
import { t } from '@app/i18n';
import type { IconName } from '@app/icons';

interface EventTypeStyle {
  label: string;
  icon: IconName;
  tone: 'vanilla' | 'sky' | 'mint';
}

export const eventTypes: Record<SchoolEventType, EventTypeStyle> = {
  EXAM: { label: t('parents.agenda.exam'), icon: 'notebook-pen', tone: 'vanilla' },
  ASSIGNMENT: { label: t('parents.agenda.delivery'), icon: 'send', tone: 'sky' },
  EVENT: { label: t('parents.agenda.event'), icon: 'star', tone: 'mint' },
};
